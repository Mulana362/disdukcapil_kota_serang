import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { canAccessAdminModule, roleLabel } from "@/lib/admin-access";
import { modules } from "@/lib/cms";
import { AdminSidebar } from "@/components/admin-sidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  const items = [
    { key: "layanan", label: "Layanan Publik" },
    { key: "berita", label: "Berita & Artikel" },
    { key: "kategori", label: "Kategori Berita" },
    ...Object.entries(modules).map(([key, v]) => ({ key, label: v.label })),
    { key: "sertifikat", label: "Sertifikat Penghargaan" },
    { key: "survei", label: "Hasil Survei" },
    { key: "audit", label: "Log Aktivitas" },
    { key: "pengguna", label: "Manajemen Pengguna" },
  ].filter(({ key }) => canAccessAdminModule(user.role, key));

  return (
    <div className="admin-shell">
      <AdminSidebar items={items} role={user.role} />
      <div className="admin-main">
        <header className="admin-top">
          <div className="admin-top-left">
            <span className="admin-status-dot" aria-hidden="true" />
            <strong>Portal Manajemen Konten Disdukcapil</strong>
            <span className="admin-top-sep" aria-hidden="true">&bull;</span>
            <span className="admin-top-sub">Pemerintah Kota Serang</span>
          </div>

          <div className="admin-top-right">
            <Link href="/" target="_blank" className="btn outline sm">
              <ExternalLink size={14} aria-hidden="true" /> Lihat Website
            </Link>

            <div className="admin-user-pill">
              <span className="admin-user-avatar" aria-hidden="true">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <div className="admin-user-meta">
                <b>{user.name}</b>
                <small>
                  <ShieldCheck size={11} aria-hidden="true" />{" "}
                  {roleLabel(user.role).toUpperCase()}
                </small>
              </div>
            </div>
          </div>
        </header>

        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
