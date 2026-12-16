"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";

function extractFilename(disposition: string | null, fallback: string): string {
  if (!disposition) return fallback;
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return match?.[1]?.trim() || fallback;
}

export function AdminSurveyExportButtons() {
  const [busyFormat, setBusyFormat] = useState<string | null>(null);

  const handleExport = async (format: "pdf" | "xlsx" | "csv") => {
    const isSecure =
      typeof window !== "undefined" && Boolean(window.isSecureContext);

    // Pada IP jaringan lokal HTTP (192.168.x.x), buka PDF langsung di viewer tab baru
    // agar 100% bebas blokir Chrome dan bisa langsung disimpan/cetak dari toolbar PDF.
    if (format === "pdf" && !isSecure) {
      window.open(
        "/admin/survei/export?format=pdf&inline=1",
        "_blank",
        "noopener,noreferrer",
      );
      return;
    }

    try {
      setBusyFormat(format);
      const res = await fetch(`/admin/survei/export?format=${format}`, {
        credentials: "same-origin",
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const stamp = new Date().toISOString().slice(0, 10);
      const fallbackName = `Rekap-Survei-IKM-Disdukcapil-Kota-Serang-${stamp}.${format}`;
      const filename = extractFilename(
        res.headers.get("content-disposition"),
        fallbackName,
      );

      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
    } catch {
      window.open(
        `/admin/survei/export?format=${format}${format === "pdf" ? "&inline=1" : ""}`,
        "_blank",
        "noopener,noreferrer",
      );
    } finally {
      setBusyFormat(null);
    }
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
      <button
        type="button"
        className="btn primary"
        disabled={busyFormat !== null}
        onClick={() => handleExport("pdf")}
      >
        <FileText size={16} aria-hidden="true" />{" "}
        {busyFormat === "pdf" ? "Menyiapkan PDF..." : "Unduh Rekap PDF"}
      </button>

      <button
        type="button"
        className="btn outline"
        disabled={busyFormat !== null}
        onClick={() => handleExport("xlsx")}
      >
        <FileSpreadsheet size={16} aria-hidden="true" />{" "}
        {busyFormat === "xlsx" ? "Menyiapkan Excel..." : "Unduh Excel (.xlsx)"}
      </button>

      <button
        type="button"
        className="btn outline"
        disabled={busyFormat !== null}
        onClick={() => handleExport("csv")}
      >
        <Download size={16} aria-hidden="true" />{" "}
        {busyFormat === "csv" ? "Menyiapkan CSV..." : "Unduh CSV"}
      </button>
    </div>
  );
}
