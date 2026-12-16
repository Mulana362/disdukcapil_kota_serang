import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { loginAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; setup?: string; logout?: string }>;
}) {
  if (await currentUser()) redirect("/admin");
  const q = await searchParams;

  let empty = false;
  try {
    empty = (await prisma.user.count()) === 0;
  } catch {
    // If DB offline, don't crash login view
  }

  return (
    <main className="auth-shell">
      {/* Centered Institutional Brand Column */}
      <div className="auth-brand">
        <div className="auth-logo-showcase">
          <Image
            unoptimized
            src="/images/logo-kota-serang.png"
            alt="Lambang Pemerintah Kota Serang"
            width={112}
            height={112}
            className="auth-logo-img"
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
            priority
          />
        </div>

        <div className="auth-brand-copy">
          <small className="auth-brand-eyebrow">PEMERINTAH KOTA SERANG</small>
          <h1>Dinas Kependudukan dan Pencatatan Sipil</h1>
          <p>Portal pengelolaan layanan dan informasi resmi kependudukan.</p>
        </div>

        <div className="auth-brand-badge">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>Akses Resmi Terotorisasi</span>
        </div>
      </div>

      {/* Concise Login Form Column */}
      <div className="auth-panel">
        <div className="auth-form-wrap">
          <Link className="text-link auth-back-link" href="/">
            <ArrowLeft size={17} aria-hidden="true" /> Kembali ke Beranda
          </Link>

          <form action={loginAction} className="auth-form">
            <div className="auth-form-head">
              <div className="eyebrow" style={{ marginBottom: "6px" }}>
                <LockKeyhole size={14} aria-hidden="true" /> PORTAL ADMINISTRATOR
              </div>
              <h2>Masuk Akun</h2>
              <p>Masukkan email dan kata sandi resmi untuk melanjutkan.</p>
            </div>

            {q.setup && (
              <p className="success-msg">
                Akun Admin utama berhasil dibuat. Silakan masuk.
              </p>
            )}

            {q.logout === "1" && (
              <p className="success-msg" role="status">Anda telah keluar dari panel administrator.</p>
            )}

            {q.logout === "server" && (
              <p className="error-msg" role="alert">
                Anda telah keluar dari perangkat ini. Sesi di server belum dapat dicabut karena gangguan basis data.
              </p>
            )}

            {q.error && (
              <p className="error-msg" role="alert">
                {q.error === "rate"
                  ? "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit."
                  : q.error === "db"
                    ? "Database belum terhubung. Pastikan layanan MariaDB (port 3307) aktif."
                    : "Email atau kata sandi tidak sesuai."}
              </p>
            )}

            <label>
              Email
              <input
                type="email"
                name="email"
                placeholder="admin@serangkota.go.id"
                required
                autoComplete="username"
                maxLength={191}
              />
            </label>

            <label>
              Kata Sandi
              <input
                type="password"
                name="password"
                placeholder="Masukkan kata sandi"
                required
                autoComplete="current-password"
                maxLength={128}
              />
            </label>

            <button type="submit" className="btn primary auth-submit-btn">
              Masuk Dashboard
            </button>

            {empty && (
              <div style={{ marginTop: "8px", textAlign: "center" }}>
                <Link className="text-link" href="/setup">
                  Buat akun Admin pertama &rarr;
                </Link>
              </div>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
