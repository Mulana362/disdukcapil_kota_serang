import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifiedSurveyFilter } from "@/lib/survey";
import { buildSurveyReportPdf } from "@/lib/survey-pdf";
import { buildSurveyReportXlsx } from "@/lib/survey-xlsx";

export const dynamic = "force-dynamic";

function formatDateTimeWib(date: Date): string {
  return `${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date)} WIB`;
}

function fileDateStamp(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

/**
 * Mitigates CSV / Spreadsheet formula injection when cells start with =, +, -, @, tab, or CR.
 */
function sanitizeSpreadsheetText(raw: string | null | undefined): string {
  const text = String(raw ?? "")
    .replace(/\r?\n/g, " ")
    .trim();
  if (/^[=+\-@\t\r]/.test(text)) {
    return `'${text}`;
  }
  return text;
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = typeof val === "number" ? String(val) : sanitizeSpreadsheetText(val);
  return `"${str.replace(/"/g, '""')}"`;
}

function ratingLabel(rating: number): string {
  if (rating >= 5) return "Sangat Puas (5/5)";
  if (rating === 4) return "Puas (4/5)";
  if (rating === 3) return "Cukup (3/5)";
  if (rating === 2) return "Kurang Puas (2/5)";
  return "Tidak Puas (1/5)";
}

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (user.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/admin?error=akses", request.url));
  }

  const rawFormat = request.nextUrl.searchParams.get("format")?.toLowerCase();
  const format: "pdf" | "csv" | "xlsx" =
    rawFormat === "csv"
      ? "csv"
      : rawFormat === "xlsx" || rawFormat === "xls"
        ? "xlsx"
        : "pdf";
  const inlinePreview = request.nextUrl.searchParams.get("inline") === "1";

  const rows = await prisma.survey.findMany({
    where: verifiedSurveyFilter,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      createdAt: true,
      name: true,
      email: true,
      service: true,
      rating: true,
      comment: true,
    },
  });

  const total = rows.length;
  const totalScore = rows.reduce((sum, r) => sum + r.rating, 0);
  const avgScore = total > 0 ? (totalScore / total).toFixed(2) : "0.00";
  const exportedAt = formatDateTimeWib(new Date());
  const stamp = fileDateStamp();

  const ratingCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const r of rows) {
    if (ratingCounts[r.rating] !== undefined) {
      ratingCounts[r.rating] += 1;
    }
  }

  const mappedRows = rows.map((r) => ({
    createdAtLabel: formatDateTimeWib(r.createdAt),
    name: r.name || "-",
    email: r.email || "-",
    service: r.service || "Pelayanan Umum",
    rating: r.rating,
    ratingCategory: ratingLabel(r.rating),
    comment: r.comment || "-",
  }));

  if (format === "pdf") {
    const pdfBytes = buildSurveyReportPdf({
      exportedAt,
      total,
      avgScore,
      ratingCounts,
      rows: mappedRows,
    });

    const filename = `Rekap-Survei-IKM-Disdukcapil-Kota-Serang-${stamp}.pdf`;
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${inlinePreview ? "inline" : "attachment"}; filename="${filename}"`,
        "Cache-Control": "no-store, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (format === "csv") {
    const lines: string[] = [
      [
        "REKAPITULASI HASIL SURVEI KEPUASAN MASYARAKAT — DISDUKCAPIL KOTA SERANG",
      ]
        .map(escapeCsvCell)
        .join(","),
      ["Waktu Unduh", exportedAt].map(escapeCsvCell).join(","),
      ["Total Responden Terverifikasi", total].map(escapeCsvCell).join(","),
      ["Skor Rata-Rata", `${avgScore} / 5.00`].map(escapeCsvCell).join(","),
      "",
      [
        "No",
        "Tanggal & Waktu (WIB)",
        "Nama Responden",
        "Alamat Email",
        "Layanan Dinilai",
        "Skor (1-5)",
        "Kategori Penilaian",
        "Saran / Masukan",
      ]
        .map(escapeCsvCell)
        .join(","),
    ];

    mappedRows.forEach((item, idx) => {
      lines.push(
        [
          idx + 1,
          item.createdAtLabel,
          item.name,
          item.email,
          item.service,
          item.rating,
          item.ratingCategory,
          item.comment,
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    });

    const csvBody = `\uFEFF${lines.join("\r\n")}\r\n`;
    return new NextResponse(csvBody, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="Rekap-Survei-IKM-Disdukcapil-Kota-Serang-${stamp}.csv"`,
        "Cache-Control": "no-store, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Modern Office Open XML (.xlsx) — macro-free so Chrome does not flag it as dangerous legacy .xls
  const xlsxBytes = buildSurveyReportXlsx({
    exportedAt,
    total,
    avgScore,
    ratingCounts,
    rows: mappedRows,
  });

  return new NextResponse(Buffer.from(xlsxBytes), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Rekap-Survei-IKM-Disdukcapil-Kota-Serang-${stamp}.xlsx"`,
      "Cache-Control": "no-store, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
