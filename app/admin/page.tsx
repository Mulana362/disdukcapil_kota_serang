import Link from "next/link";
import {
  FileText,
  Users,
  Layers,
  Star,
  ArrowUpRight,
  FolderOpen,
  Plus,
  ShieldCheck,
  Building2,
  Megaphone,
  HelpCircle,
  Download,
  Clock,
  ImageIcon,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { canAccessAdminModule } from "@/lib/admin-access";
import { dateLabel } from "@/lib/cms";
import { verifiedSurveyFilter } from "@/lib/survey";

export const dynamic = "force-dynamic";

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const u = await requireUser();
  const q = await searchParams;
  const accessNotice = q.error ? (
    <p className="error-msg" role="alert">
      Hak akses akun Anda tidak mencukupi untuk membuka modul tersebut.
    </p>
  ) : null;

  if (u.role === "EDITOR") {
    return (
      <>
        <section className="admin-hero-card">
          <div className="admin-hero-copy">
            <h1>Ruang Kerja Editor</h1>
            <p>
              Tulis berita dan unggah foto galeri sebagai draf. Admin meninjau dan
              menerbitkan konten.
            </p>
            <div className="admin-hero-actions">
              <Link className="btn white-solid" href="/admin/berita?new=1">
                <Plus size={16} aria-hidden="true" /> Buat Draf Berita
              </Link>
              <Link className="btn outline-light" href="/admin/galeri?new=1">
                <Plus size={16} aria-hidden="true" /> Buat Draf Galeri
              </Link>
            </div>
          </div>
        </section>

        {accessNotice}

        <section className="card admin-panel-card" aria-labelledby="editor-drafts-heading">
          <div className="admin-panel-head">
            <h2 id="editor-drafts-heading">Kelola Draf</h2>
          </div>
          <div className="admin-shortcut-grid">
            <Link href="/admin/berita" className="admin-shortcut-item">
              <span className="admin-shortcut-icon" aria-hidden="true">
                <FileText size={18} />
              </span>
              <strong>Berita &amp; Artikel</strong>
            </Link>
            <Link href="/admin/galeri" className="admin-shortcut-item">
              <span className="admin-shortcut-icon" aria-hidden="true">
                <ImageIcon size={18} />
              </span>
              <strong>Galeri Dokumentasi</strong>
            </Link>
          </div>
        </section>
      </>
    );
  }

  const canViewSurvey = canAccessAdminModule(u.role, "survei");
  const canViewAudit = canAccessAdminModule(u.role, "audit");
  const canViewUsers = canAccessAdminModule(u.role, "pengguna");

  let articleCount = 0;
  let serviceCount = 0;
  let contentCount = 0;
  let leaderCount = 0;
  let surveyCount = 0;
  let surveyAvg = 0;
  let userCount = 0;
  let recentLogs: {
    id: number;
    action: string;
    detail: string;
    createdAt: Date;
    user: { name: string } | null;
  }[] = [];

  try {
    const [aCnt, sCnt, cCnt, lCnt, survey, uCnt, logs] = await Promise.all([
      prisma.article.count({ where: { deletedAt: null } }),
      prisma.service.count({ where: { deletedAt: null } }),
      prisma.contentEntry.count(),
      prisma.contentEntry.count({
        where: { kind: { in: ["pimpinan", "kepala_dinas"] } },
      }),
      canViewSurvey
        ? prisma.survey.aggregate({
            where: verifiedSurveyFilter,
            _count: { _all: true },
            _avg: { rating: true },
          })
        : null,
      canViewUsers ? prisma.user.count({ where: { isActive: true } }) : 0,
      canViewAudit
        ? prisma.auditLog.findMany({
            orderBy: { createdAt: "desc" },
            take: 6,
            include: { user: { select: { name: true } } },
          })
        : [],
    ]);
    articleCount = aCnt;
    serviceCount = sCnt;
    contentCount = cCnt;
    leaderCount = lCnt;
    surveyCount = survey?._count._all ?? 0;
    surveyAvg = survey?._avg.rating ?? 0;
    userCount = uCnt;
    recentLogs = logs;
  } catch {
    // Fallback metrics when DB offline
  }

  const kpis = [
    {
      name: "Layanan Publik",
      value: String(serviceCount),
      sub: "Katalog & standar persyaratan",
      Icon: Layers,
      href: "/admin/layanan",
    },
    {
      name: "Berita & Artikel",
      value: String(articleCount),
      sub: "Publikasi kegiatan kedinasan",
      Icon: FileText,
      href: "/admin/berita",
    },
    {
      name: "Pimpinan Daerah & Dinas",
      value: String(leaderCount),
      sub: "Wali Kota, Wakil & Kepala Dinas",
      Icon: Users,
      href: "/admin/pimpinan",
    },
    {
      name: "Modul Konten Portal",
      value: String(contentCount),
      sub: "Profil, pengumuman, galeri & SOP",
      Icon: FolderOpen,
      href: "/admin/profil",
    },
    ...(canViewSurvey ? [{
      name: "Survei Kepuasan (IKM)",
      value: surveyCount > 0 ? `${surveyAvg.toFixed(1)} / 5` : "0",
      sub: `${surveyCount} tanggapan terverifikasi email`,
      Icon: Star,
      href: "/admin/survei",
    }] : []),
    ...(canViewUsers ? [{
      name: "Pengelola Aktif",
      value: String(userCount),
      sub: "Akun administrator & editor",
      Icon: ShieldCheck,
      href: "/admin/pengguna",
    }] : []),
  ];

  const shortcuts = [
    {
      title: "Pimpinan Daerah",
      desc: "Perbarui profil & foto Wali Kota / Wakil Wali Kota",
      href: "/admin/pimpinan",
      Icon: Users,
    },
    {
      title: "Sambutan Kepala Dinas",
      desc: "Kelola foto & teks sambutan Kepala Disdukcapil",
      href: "/admin/kepala_dinas",
      Icon: Building2,
    },
    {
      title: "Pengumuman & Agenda",
      desc: "Terbitkan pemberitahuan layanan dan jadwal lapangan",
      href: "/admin/pengumuman",
      Icon: Megaphone,
    },
    {
      title: "Dokumen & Formulir",
      desc: "Unggah tautan formulir F-1.01, F-1.02, F-2.01 & SOP",
      href: "/admin/unduhan",
      Icon: Download,
    },
    {
      title: "Tanya Jawab (FAQ)",
      desc: "Susun daftar pertanyaan umum masyarakat",
      href: "/admin/faq",
      Icon: HelpCircle,
    },
    ...(canViewSurvey ? [{
      title: "Hasil Survei Email",
      desc: "Pantau skor IKM & masukan warga terverifikasi",
      href: "/admin/survei",
      Icon: Star,
    }] : []),
  ];

  return (
    <>
      {/* Executive Welcome Hero Card */}
      <section className="admin-hero-card">
        <div className="admin-hero-copy">
          <span className="admin-hero-badge">PUSAT KENDALI PORTAL RESMI</span>
          <h1>Selamat Datang, {u.name}</h1>
          <p>
            Kelola informasi pelayanan kependudukan, profil pimpinan, publikasi
            berita, dokumen resmi, serta evaluasi survei masyarakat Kota Serang
            secara terpusat dan akurat.
          </p>
          <div className="admin-hero-actions">
            <Link className="btn white-solid" href="/admin/berita?new=1">
              <Plus size={16} aria-hidden="true" /> Tulis Berita Baru
            </Link>
            <Link className="btn outline-light" href="/admin/layanan?new=1">
              <Plus size={16} aria-hidden="true" /> Tambah Layanan
            </Link>
            <Link className="btn outline-light" href="/admin/pimpinan">
              Kelola Pimpinan <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {accessNotice}

      {/* Balanced 3x2 Executive KPI Grid */}
      <section aria-label="Ringkasan Statistik Sistem">
        <div className="admin-kpi-grid">
          {kpis.map((item) => (
            <Link className="admin-kpi-card" href={item.href} key={item.name}>
              <div className="admin-kpi-top">
                <span className="admin-kpi-label">{item.name}</span>
                <span className="admin-kpi-icon" aria-hidden="true">
                  <item.Icon size={19} />
                </span>
              </div>
              <strong className="admin-kpi-value">{item.value}</strong>
              <span className="admin-kpi-sub">{item.sub}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Two-Column Executive Workspace: Quick Modules & Live Activity Log */}
      <div className={canViewAudit ? "admin-dashboard-split" : undefined}>
        <section className="card admin-panel-card">
          <div className="admin-panel-head">
            <div>
              <div className="eyebrow">AKSES CEPAT</div>
              <h2>Pintasan Modul Utama</h2>
            </div>
          </div>

          <div className="admin-shortcut-grid">
            {shortcuts.map((s) => (
              <Link key={s.href} href={s.href} className="admin-shortcut-item">
                <span className="admin-shortcut-icon" aria-hidden="true">
                  <s.Icon size={18} />
                </span>
                <div>
                  <strong>{s.title}</strong>
                  <small>{s.desc}</small>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {canViewAudit && (
          <section className="card admin-panel-card">
            <div className="admin-panel-head">
              <div>
                <div className="eyebrow">PEMANTAUAN</div>
                <h2>Aktivitas Terbaru</h2>
              </div>
              <Link className="text-link" href="/admin/audit">
                Semua Log <ArrowUpRight size={15} />
              </Link>
            </div>

            {recentLogs.length > 0 ? (
              <div className="admin-activity-list">
                {recentLogs.map((log) => (
                  <div className="admin-activity-item" key={log.id}>
                    <span className="admin-activity-dot" aria-hidden="true" />
                    <div className="admin-activity-body">
                      <strong>{log.action === "SURVEY_SUBMIT" ? "Pengisian survei" : log.detail}</strong>
                      <small>
                        <Clock size={12} aria-hidden="true" />{" "}
                        {log.user?.name || "Responden Publik"} &bull;{" "}
                        {dateLabel(log.createdAt)}
                      </small>
                    </div>
                    <span className="status-pill status-published">
                      {log.action}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="admin-empty-mini">
                Belum ada aktivitas terbaru yang tercatat hari ini.
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
