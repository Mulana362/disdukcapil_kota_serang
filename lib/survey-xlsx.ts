import { deflateRawSync } from "node:zlib";

export interface SurveyXlsxRow {
  createdAtLabel: string;
  name: string;
  email: string;
  service: string;
  rating: number;
  ratingCategory: string;
  comment: string;
}

export interface SurveyXlsxPayload {
  exportedAt: string;
  total: number;
  avgScore: string;
  ratingCounts: Record<number, number>;
  rows: SurveyXlsxRow[];
}

function sanitizeCellText(raw: string | null | undefined): string {
  const text = String(raw ?? "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, " ")
    .replace(/\r?\n/g, " ")
    .trim();
  if (/^[=+\-@\t\r]/.test(text)) {
    return `'${text}`;
  }
  return text;
}

function xmlEscape(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colLetter(colIdx: number): string {
  let n = colIdx + 1;
  let s = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

type CellSpec =
  | { kind: "str"; value: string; style?: number }
  | { kind: "num"; value: number; style?: number }
  | { kind: "empty"; style?: number };

function buildWorksheetXml(
  colWidths: number[],
  rows: CellSpec[][],
): string {
  const colsXml = colWidths
    .map(
      (w, idx) =>
        `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`,
    )
    .join("");

  const rowsXml = rows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      const cellsXml = cells
        .map((cell, cIdx) => {
          const ref = `${colLetter(cIdx)}${rowNum}`;
          const sAttr = cell.style !== undefined ? ` s="${cell.style}"` : "";
          if (cell.kind === "empty") {
            return cell.style !== undefined ? `<c r="${ref}"${sAttr}/>` : "";
          }
          if (cell.kind === "num") {
            return `<c r="${ref}"${sAttr}><v>${cell.value}</v></c>`;
          }
          const clean = xmlEscape(sanitizeCellText(cell.value));
          return `<c r="${ref}"${sAttr} t="inlineStr"><is><t xml:space="preserve">${clean}</t></is></c>`;
        })
        .filter(Boolean)
        .join("");
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join("");

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${rowsXml}</sheetData>` +
    `</worksheet>`
  );
}

// Precomputed CRC32 table for ZIP archive assembly
const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(entries: Array<{ name: string; data: Buffer }>): Uint8Array {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const uncompressed = entry.data;
    const compressed = deflateRawSync(uncompressed);
    const crc = crc32(uncompressed);

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // Compression method: Deflate (8)
    localHeader.writeUInt16LE(0, 10); // Mod time
    localHeader.writeUInt16LE(0x5990, 12); // Mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    nameBuf.copy(localHeader, 30);

    localParts.push(localHeader, compressed);

    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory header signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // Deflate
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5990, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    nameBuf.copy(centralHeader, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return new Uint8Array(Buffer.concat([...localParts, centralBuf, eocd]));
}

/**
 * Generates a modern Office Open XML (.xlsx) workbook without external dependencies.
 * Unlike legacy .xls files (which Chrome blocks as dangerous Office macro containers on HTTP LAN IPs),
 * macro-free .xlsx workbooks open cleanly in Excel/LibreOffice/Google Sheets without browser blocks.
 */
export function buildSurveyReportXlsx(data: SurveyXlsxPayload): Uint8Array {
  // Styles:
  // 0 = Default
  // 1 = Title (Bold 12pt)
  // 2 = Subtitle / Meta (10pt muted)
  // 3 = Table Header (Bold white on dark charcoal #2B2E35, bordered, centered)
  // 4 = Body Cell Left (bordered, wrapText)
  // 5 = Body Cell Center (bordered, centered)
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="4">
    <font><sz val="10"/><color rgb="FF1F242D"/><name val="Calibri"/></font>
    <font><b/><sz val="12"/><color rgb="FF1F242D"/><name val="Calibri"/></font>
    <font><sz val="10"/><color rgb="FF4B5563"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF2B2E35"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD1D5DB"/></left>
      <right style="thin"><color rgb="FFD1D5DB"/></right>
      <top style="thin"><color rgb="FFD1D5DB"/></top>
      <bottom style="thin"><color rgb="FFD1D5DB"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">
      <alignment vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
  </cellXfs>
</styleSheet>`;

  // Sheet 1: Data Responden Survei
  const sheet1Rows: CellSpec[][] = [
    [
      {
        kind: "str",
        value:
          "REKAPITULASI HASIL SURVEI KEPUASAN MASYARAKAT — DISDUKCAPIL KOTA SERANG",
        style: 1,
      },
    ],
    [
      {
        kind: "str",
        value: `Waktu Unduh: ${data.exportedAt} | Total Responden: ${data.total} | Skor Rata-Rata: ${data.avgScore} / 5.00`,
        style: 2,
      },
    ],
    [],
    [
      { kind: "str", value: "No", style: 3 },
      { kind: "str", value: "Tanggal & Waktu (WIB)", style: 3 },
      { kind: "str", value: "Nama Responden", style: 3 },
      { kind: "str", value: "Alamat Email", style: 3 },
      { kind: "str", value: "Layanan Dinilai", style: 3 },
      { kind: "str", value: "Skor", style: 3 },
      { kind: "str", value: "Kategori", style: 3 },
      { kind: "str", value: "Saran / Masukan", style: 3 },
    ],
    ...data.rows.map<CellSpec[]>((r, idx) => [
      { kind: "num", value: idx + 1, style: 5 },
      { kind: "str", value: r.createdAtLabel, style: 4 },
      { kind: "str", value: r.name || "-", style: 4 },
      { kind: "str", value: r.email || "-", style: 4 },
      { kind: "str", value: r.service, style: 4 },
      { kind: "num", value: r.rating, style: 5 },
      { kind: "str", value: r.ratingCategory, style: 4 },
      { kind: "str", value: r.comment || "-", style: 4 },
    ]),
  ];

  const sheet1Xml = buildWorksheetXml(
    [7, 26, 22, 28, 30, 10, 20, 42],
    sheet1Rows,
  );

  // Sheet 2: Ringkasan Distribusi
  const ratingLabel = (star: number) =>
    star === 5
      ? "Sangat Puas (5/5)"
      : star === 4
        ? "Puas (4/5)"
        : star === 3
          ? "Cukup (3/5)"
          : star === 2
            ? "Kurang Puas (2/5)"
            : "Tidak Puas (1/5)";

  const sheet2Rows: CellSpec[][] = [
    [
      {
        kind: "str",
        value: "RINGKASAN DISTRIBUSI TINGKAT KEPUASAN MASYARAKAT",
        style: 1,
      },
    ],
    [
      {
        kind: "str",
        value: `Total Penilaian Terverifikasi: ${data.total} | Skor Rata-Rata: ${data.avgScore} / 5.00`,
        style: 2,
      },
    ],
    [],
    [
      { kind: "str", value: "Bintang", style: 3 },
      { kind: "str", value: "Keterangan", style: 3 },
      { kind: "str", value: "Jumlah Responden", style: 3 },
      { kind: "str", value: "Persentase", style: 3 },
    ],
    ...[5, 4, 3, 2, 1].map<CellSpec[]>((star) => {
      const cnt = data.ratingCounts[star] || 0;
      const pct =
        data.total > 0 ? `${((cnt / data.total) * 100).toFixed(1)}%` : "0.0%";
      return [
        { kind: "str", value: `${star} Bintang`, style: 5 },
        { kind: "str", value: ratingLabel(star), style: 4 },
        { kind: "num", value: cnt, style: 5 },
        { kind: "str", value: pct, style: 5 },
      ];
    }),
  ];

  const sheet2Xml = buildWorksheetXml([14, 24, 20, 14], sheet2Rows);

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Data Responden Survei" sheetId="1" r:id="rId1"/>
    <sheet name="Ringkasan Distribusi" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  return buildZip([
    { name: "[Content_Types].xml", data: Buffer.from(contentTypesXml, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(rootRelsXml, "utf8") },
    { name: "xl/workbook.xml", data: Buffer.from(workbookXml, "utf8") },
    { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(workbookRelsXml, "utf8") },
    { name: "xl/styles.xml", data: Buffer.from(stylesXml, "utf8") },
    { name: "xl/worksheets/sheet1.xml", data: Buffer.from(sheet1Xml, "utf8") },
    { name: "xl/worksheets/sheet2.xml", data: Buffer.from(sheet2Xml, "utf8") },
  ]);
}
