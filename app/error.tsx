"use client";

import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="wrap section narrow" style={{ textAlign: "center", paddingBlock: "80px" }}>
      <div className="card form-card" style={{ alignItems: "center" }}>
        <AlertTriangle size={56} style={{ color: "var(--accent-gold)" }} />
        <h1 style={{ fontSize: "2rem" }}>Portal Sedang Dalam Pemeliharaan</h1>
        <p style={{ maxWidth: "460px", color: "var(--text-muted)" }}>
          Terjadi kendala saat memuat data layanan. Silakan coba muat ulang halaman atau kembali ke beranda.
        </p>
        <div style={{ display: "flex", gap: "12px", marginTop: "12px" }}>
          <button type="button" className="btn primary" onClick={reset}>
            <RefreshCw size={16} /> Coba Muat Ulang
          </button>
          <Link className="btn outline" href="/">
            <Home size={16} /> Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
