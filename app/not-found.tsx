import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";

export const dynamic = "force-dynamic";

export default function NotFound() {
  return (
    <main className="wrap section narrow" style={{ textAlign: "center", paddingBlock: "80px" }}>
      <div className="card form-card" style={{ alignItems: "center" }}>
        <FileQuestion size={56} className="accent-icon" />
        <h1 style={{ fontSize: "2rem" }}>Halaman Tidak Ditemukan</h1>
        <p style={{ maxWidth: "440px", color: "var(--text-muted)" }}>
          Maaf, halaman atau dokumen kependudukan yang Anda cari tidak tersedia atau tautan telah dipindahkan.
        </p>
        <Link className="btn primary" href="/" style={{ marginTop: "12px" }}>
          <ArrowLeft size={16} /> Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
