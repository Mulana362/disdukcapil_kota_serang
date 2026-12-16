import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface SurveyPdfRow {
  createdAtLabel: string;
  name: string;
  email: string;
  service: string;
  rating: number;
  ratingCategory: string;
  comment: string;
}

export interface SurveyPdfPayload {
  exportedAt: string;
  total: number;
  avgScore: string;
  ratingCounts: Record<number, number>;
  rows: SurveyPdfRow[];
}

interface JpegAsset {
  bytes: Buffer;
  width: number;
  height: number;
  colorSpace: "/DeviceRGB" | "/DeviceGray";
}

function loadJpegAsset(relativePublicPath: string): JpegAsset | null {
  try {
    const bytes = readFileSync(join(process.cwd(), "public", relativePublicPath));
    if (bytes.length < 16 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      return null;
    }
    let idx = 2;
    while (idx + 8 < bytes.length) {
      if (bytes[idx] !== 0xff) {
        idx += 1;
        continue;
      }
      const marker = bytes[idx + 1];
      if (marker === 0xd8 || marker === 0xd9) {
        idx += 2;
        continue;
      }
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = bytes.readUInt16BE(idx + 5);
        const width = bytes.readUInt16BE(idx + 7);
        const components = bytes[idx + 9];
        if (!width || !height) return null;
        return {
          bytes,
          width,
          height,
          colorSpace: components === 1 ? "/DeviceGray" : "/DeviceRGB",
        };
      }
      const segLen = bytes.readUInt16BE(idx + 2);
      if (segLen < 2) break;
      idx += 2 + segLen;
    }
    return null;
  } catch {
    return null;
  }
}

// Approximate character widths in Helvetica (per 1000 em units) for accurate centered Kop Surat text
function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  let units = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === " ") units += 278;
    else if ("IJltij1.,:;!|'()[]".includes(ch)) units += bold ? 310 : 278;
    else if ("MWm@%".includes(ch)) units += bold ? 889 : 833;
    else if (ch >= "A" && ch <= "Z") units += bold ? 705 : 667;
    else units += bold ? 575 : 535;
  }
  return (units / 1000) * fontSize;
}

function pdfSafeText(raw: string): string {
  const cleaned = String(raw ?? "")
    .normalize("NFKC")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "*")
    .replace(/\u2605/g, "*")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const normalized = String(text ?? "")
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return ["-"];

  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        lines.push(current);
        current = "";
      }
      for (let i = 0; i < word.length; i += maxChars) {
        lines.push(word.slice(i, i + maxChars));
      }
      continue;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : ["-"];
}

/**
 * Generates an official A4 Landscape government PDF report (%PDF-1.4)
 * featuring a formal balanced Kop Surat with both:
 *  - Left emblem: Lambang Pemerintah Kota Serang (`logo-kota-serang-pdf.jpg`)
 *  - Right emblem: Logo Disdukcapil Kota Serang (`logo-disdukcapil-kota-serang.jpg`)
 */
export function buildSurveyReportPdf(data: SurveyPdfPayload): Uint8Array {
  const PAGE_W = 841.89; // A4 Landscape width (pt)
  const PAGE_H = 595.28; // A4 Landscape height (pt)
  const MARGIN_X = 36;
  const TABLE_W = PAGE_W - MARGIN_X * 2; // 769.89 pt
  const CENTER_X = PAGE_W / 2;

  const kotaLogo = loadJpegAsset("images/logo-kota-serang-pdf.jpg");
  const dukcapilLogo = loadJpegAsset("images/logo-disdukcapil-kota-serang.jpg");

  const cols = [
    { label: "No", width: 32, maxChars: 4 },
    { label: "Tanggal & Waktu (WIB)", width: 132, maxChars: 24 },
    { label: "Responden & Email", width: 164, maxChars: 30 },
    { label: "Layanan Dinilai", width: 150, maxChars: 27 },
    { label: "Skor", width: 78, maxChars: 14 },
    { label: "Saran / Masukan", width: TABLE_W - 556, maxChars: 39 },
  ];

  const pageStreams: string[] = [];
  let cmds: string[] = [];
  let cursorY = PAGE_H - 34;
  let pageNumber = 1;

  const drawText = (
    text: string,
    x: number,
    y: number,
    size: number,
    bold = false,
    rgb: [number, number, number] = [0.12, 0.14, 0.18],
  ) => {
    cmds.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfSafeText(text)}) Tj ET`,
    );
  };

  const drawCenteredText = (
    text: string,
    y: number,
    size: number,
    bold = false,
    rgb: [number, number, number] = [0.12, 0.14, 0.18],
  ) => {
    const estW = estimateTextWidth(text, size, bold);
    drawText(text, Math.max(MARGIN_X, CENTER_X - estW / 2), y, size, bold, rgb);
  };

  const drawImage = (
    xObjectName: "ImKota" | "ImDinas",
    x: number,
    y: number,
    w: number,
    h: number,
  ) => {
    cmds.push(
      `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /${xObjectName} Do Q`,
    );
  };

  const drawRectFill = (
    x: number,
    y: number,
    w: number,
    h: number,
    rgb: [number, number, number],
  ) => {
    cmds.push(
      `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`,
    );
  };

  const drawRectStroke = (
    x: number,
    y: number,
    w: number,
    h: number,
    lineW = 0.6,
    rgb: [number, number, number] = [0.83, 0.85, 0.88],
  ) => {
    cmds.push(
      `${lineW} w ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`,
    );
  };

  const drawLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    lineW = 0.6,
    rgb: [number, number, number] = [0.83, 0.85, 0.88],
  ) => {
    cmds.push(
      `${lineW} w ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`,
    );
  };

  const drawOfficialKopSurat = () => {
    // Formal Government Letterhead Block (height ~62pt)
    const kopTop = PAGE_H - 28;
    const kopBottom = kopTop - 60;
    const logoSize = 52;

    if (kotaLogo) {
      const aspect = kotaLogo.width / kotaLogo.height;
      const h = logoSize;
      const w = logoSize * aspect;
      drawImage("ImKota", MARGIN_X + 4, kopBottom + 4, w, h);
    }

    if (dukcapilLogo) {
      const aspect = dukcapilLogo.width / dukcapilLogo.height;
      const h = logoSize;
      const w = logoSize * aspect;
      drawImage(
        "ImDinas",
        PAGE_W - MARGIN_X - w - 4,
        kopBottom + 4,
        w,
        h,
      );
    }

    drawCenteredText(
      "PEMERINTAH KOTA SERANG",
      kopTop - 15,
      11.5,
      true,
      [0.2, 0.23, 0.28],
    );
    drawCenteredText(
      "DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL",
      kopTop - 32,
      15.5,
      true,
      [0.1, 0.12, 0.16],
    );
    drawCenteredText(
      "Jl. Jend. Sudirman No.5, Sumurpecung, Kec. Serang, Kota Serang, Provinsi Banten 42118",
      kopTop - 46,
      8.8,
      false,
      [0.32, 0.35, 0.4],
    );
    drawCenteredText(
      "Portal Resmi Pelayanan Administrasi Kependudukan Kota Serang",
      kopTop - 57,
      8,
      false,
      [0.44, 0.47, 0.52],
    );

    // Classic Indonesian Official Kop Surat Double Rule (Thick + Thin line)
    const lineY = kopBottom - 5;
    drawLine(MARGIN_X, lineY, PAGE_W - MARGIN_X, lineY, 2.0, [0.12, 0.14, 0.18]);
    drawLine(
      MARGIN_X,
      lineY - 2.6,
      PAGE_W - MARGIN_X,
      lineY - 2.6,
      0.6,
      [0.12, 0.14, 0.18],
    );

    cursorY = lineY - 20;
  };

  const drawTableHeader = () => {
    const h = 24;
    const topY = cursorY;
    const bottomY = topY - h;
    drawRectFill(MARGIN_X, bottomY, TABLE_W, h, [0.17, 0.18, 0.21]);

    let x = MARGIN_X;
    for (const col of cols) {
      drawText(col.label, x + 6, bottomY + 8, 8.5, true, [1, 1, 1]);
      x += col.width;
    }
    cursorY = bottomY;
  };

  const finishCurrentPage = () => {
    drawLine(MARGIN_X, 28, PAGE_W - MARGIN_X, 28, 0.5, [0.82, 0.84, 0.87]);
    drawText(
      "Dokumen Rekapitulasi Resmi — Dinas Kependudukan dan Pencatatan Sipil Pemerintah Kota Serang",
      MARGIN_X,
      17,
      7.5,
      false,
      [0.42, 0.45, 0.5],
    );
    drawText(
      `Halaman ${pageNumber}`,
      PAGE_W - MARGIN_X - 48,
      17,
      7.5,
      true,
      [0.3, 0.33, 0.38],
    );
    pageStreams.push(cmds.join("\n"));
    cmds = [];
  };

  const startContinuationPage = () => {
    finishCurrentPage();
    pageNumber += 1;
    drawOfficialKopSurat();
    drawText(
      "LAPORAN REKAPITULASI HASIL SURVEI KEPUASAN MASYARAKAT (LANJUTAN)",
      MARGIN_X,
      cursorY,
      10.5,
      true,
      [0.14, 0.16, 0.2],
    );
    cursorY -= 12;
    drawTableHeader();
  };

  // --- PAGE 1 OFFICIAL KOP SURAT + TITLE + SUMMARY ---
  drawOfficialKopSurat();

  drawText(
    "LAPORAN REKAPITULASI HASIL SURVEI KEPUASAN MASYARAKAT (IKM)",
    MARGIN_X,
    cursorY,
    11.5,
    true,
    [0.12, 0.14, 0.18],
  );
  const printedLabel = `Dicetak pada: ${data.exportedAt}`;
  const printedW = estimateTextWidth(printedLabel, 8.5, false);
  drawText(
    printedLabel,
    PAGE_W - MARGIN_X - printedW,
    cursorY,
    8.5,
    false,
    [0.36, 0.39, 0.44],
  );
  cursorY -= 14;

  // Summary Box
  const boxH = 46;
  const boxBottom = cursorY - boxH;
  drawRectFill(MARGIN_X, boxBottom, TABLE_W, boxH, [0.965, 0.96, 0.945]);
  drawRectStroke(MARGIN_X, boxBottom, TABLE_W, boxH, 0.8, [0.85, 0.82, 0.76]);

  drawText(
    "TOTAL RESPONDEN TERVERIFIKASI",
    MARGIN_X + 14,
    boxBottom + 31,
    7.5,
    true,
    [0.42, 0.45, 0.5],
  );
  drawText(
    `${data.total} Responden`,
    MARGIN_X + 14,
    boxBottom + 13,
    12.5,
    true,
    [0.12, 0.14, 0.18],
  );

  drawLine(
    MARGIN_X + 185,
    boxBottom + 8,
    MARGIN_X + 185,
    boxBottom + boxH - 8,
    0.6,
    [0.85, 0.82, 0.76],
  );

  drawText(
    "SKOR RATA-RATA KEPUASAN",
    MARGIN_X + 200,
    boxBottom + 31,
    7.5,
    true,
    [0.42, 0.45, 0.5],
  );
  drawText(
    `${data.avgScore} / 5.00`,
    MARGIN_X + 200,
    boxBottom + 13,
    12.5,
    true,
    [0.12, 0.14, 0.18],
  );

  drawLine(
    MARGIN_X + 360,
    boxBottom + 8,
    MARGIN_X + 360,
    boxBottom + boxH - 8,
    0.6,
    [0.85, 0.82, 0.76],
  );

  drawText(
    "DISTRIBUSI PENILAIAN (BINTANG 5 S.D. BINTANG 1)",
    MARGIN_X + 375,
    boxBottom + 31,
    7.5,
    true,
    [0.42, 0.45, 0.5],
  );
  const distLine = [5, 4, 3, 2, 1]
    .map((star) => {
      const cnt = data.ratingCounts[star] || 0;
      const pct = data.total > 0 ? Math.round((cnt / data.total) * 100) : 0;
      return `${star} Bintang: ${cnt} (${pct}%)`;
    })
    .join("   |   ");
  drawText(
    distLine,
    MARGIN_X + 375,
    boxBottom + 14,
    8.5,
    true,
    [0.18, 0.2, 0.25],
  );

  cursorY = boxBottom - 14;

  // --- RESPONDENT TABLE ---
  drawTableHeader();

  if (data.rows.length === 0) {
    const emptyH = 32;
    drawRectStroke(MARGIN_X, cursorY - emptyH, TABLE_W, emptyH);
    drawText(
      "Belum ada data penilaian responden terverifikasi.",
      MARGIN_X + 12,
      cursorY - 20,
      9,
      false,
      [0.4, 0.43, 0.48],
    );
    cursorY -= emptyH;
  } else {
    data.rows.forEach((row, index) => {
      const colLines = [
        [String(index + 1)],
        wrapText(row.createdAtLabel, cols[1].maxChars),
        [
          ...wrapText(row.name || "-", cols[2].maxChars),
          ...wrapText(row.email || "-", cols[2].maxChars),
        ],
        wrapText(row.service, cols[3].maxChars),
        [`${row.rating} / 5`, row.ratingCategory.replace(/\s*\(\d\/5\)/, "")],
        wrapText(row.comment || "-", cols[5].maxChars),
      ];

      const maxLineCount = Math.max(...colLines.map((l) => l.length));
      const lineH = 11;
      const rowH = Math.max(24, maxLineCount * lineH + 10);

      if (cursorY - rowH < 42) {
        startContinuationPage();
      }

      const rowBottom = cursorY - rowH;
      if (index % 2 === 1) {
        drawRectFill(MARGIN_X, rowBottom, TABLE_W, rowH, [0.98, 0.98, 0.975]);
      }
      drawRectStroke(MARGIN_X, rowBottom, TABLE_W, rowH, 0.5, [0.86, 0.87, 0.89]);

      let x = MARGIN_X;
      colLines.forEach((lines, colIdx) => {
        lines.forEach((line, lineIdx) => {
          const textY = cursorY - 13 - lineIdx * lineH;
          const isBold =
            (colIdx === 2 && lineIdx === 0) || (colIdx === 4 && lineIdx === 0);
          const color: [number, number, number] =
            colIdx === 2 && lineIdx > 0
              ? [0.42, 0.45, 0.5]
              : [0.13, 0.15, 0.19];
          drawText(line, x + 6, textY, 8.2, isBold, color);
        });
        if (colIdx > 0) {
          drawLine(x, rowBottom, x, cursorY, 0.4, [0.88, 0.89, 0.91]);
        }
        x += cols[colIdx].width;
      });

      cursorY = rowBottom;
    });
  }

  finishCurrentPage();

  // --- ASSEMBLE PDF BINARY OBJECTS (WITH EMBEDDED JPEG XOBJECTS) ---
  const objBuffers: Array<Buffer | null> = [null]; // 1-based indexing
  const addStringObj = (body: string): number => {
    const id = objBuffers.length;
    objBuffers.push(Buffer.from(body, "latin1"));
    return id;
  };
  const addBinaryStreamObj = (dictEntries: string, binary: Buffer): number => {
    const id = objBuffers.length;
    const head = Buffer.from(
      `<< ${dictEntries} /Length ${binary.length} >>\nstream\n`,
      "latin1",
    );
    const tail = Buffer.from("\nendstream", "latin1");
    objBuffers.push(Buffer.concat([head, binary, tail]));
    return id;
  };

  const catalogId = addStringObj("<< /Type /Catalog /Pages 2 0 R >>"); // id = 1
  const pagesPlaceholderId = addStringObj(""); // id = 2 (filled after pages)
  const fontRegularId = addStringObj(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  );
  const fontBoldId = addStringObj(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  );

  const xObjectEntries: string[] = [];
  if (kotaLogo) {
    const kotaObjId = addBinaryStreamObj(
      `/Type /XObject /Subtype /Image /Width ${kotaLogo.width} /Height ${kotaLogo.height} /ColorSpace ${kotaLogo.colorSpace} /BitsPerComponent 8 /Filter /DCTDecode`,
      kotaLogo.bytes,
    );
    xObjectEntries.push(`/ImKota ${kotaObjId} 0 R`);
  }
  if (dukcapilLogo) {
    const dinasObjId = addBinaryStreamObj(
      `/Type /XObject /Subtype /Image /Width ${dukcapilLogo.width} /Height ${dukcapilLogo.height} /ColorSpace ${dukcapilLogo.colorSpace} /BitsPerComponent 8 /Filter /DCTDecode`,
      dukcapilLogo.bytes,
    );
    xObjectEntries.push(`/ImDinas ${dinasObjId} 0 R`);
  }

  const xObjectResourceStr =
    xObjectEntries.length > 0
      ? ` /XObject << ${xObjectEntries.join(" ")} >>`
      : "";

  const pageObjIds: number[] = [];
  for (const streamContent of pageStreams) {
    const contentBuf = Buffer.from(streamContent, "latin1");
    const contentObjId = addBinaryStreamObj("", contentBuf);
    const pageObjId = addStringObj(
      `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] ` +
        `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >>${xObjectResourceStr} >> ` +
        `/Contents ${contentObjId} 0 R >>`,
    );
    pageObjIds.push(pageObjId);
  }

  objBuffers[pagesPlaceholderId] = Buffer.from(
    `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>`,
    "latin1",
  );

  const chunks: Buffer[] = [
    Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "latin1"),
  ];
  const offsets: number[] = [0];
  let byteOffset = chunks[0].length;

  for (let id = 1; id < objBuffers.length; id++) {
    offsets[id] = byteOffset;
    const prefix = Buffer.from(`${id} 0 obj\n`, "latin1");
    const suffix = Buffer.from("\nendobj\n", "latin1");
    const body = objBuffers[id]!;
    chunks.push(prefix, body, suffix);
    byteOffset += prefix.length + body.length + suffix.length;
  }

  const xrefOffset = byteOffset;
  const xrefLines = [`xref\n0 ${objBuffers.length}\n0000000000 65535 f \n`];
  for (let id = 1; id < objBuffers.length; id++) {
    xrefLines.push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  }
  const trailer =
    xrefLines.join("") +
    `trailer\n<< /Size ${objBuffers.length} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(Buffer.from(trailer, "latin1"));

  return new Uint8Array(Buffer.concat(chunks));
}
