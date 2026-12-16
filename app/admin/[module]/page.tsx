import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Plus, ArrowLeft, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { canAccessAdminModule, canEditContent } from "@/lib/admin-access";
import { isModule, modules, dateLabel, moduleUsesImage } from "@/lib/cms";
import { saveContent } from "@/lib/actions";
import {
  Field,
  Area,
  ImageUploadField,
  VideoUploadField,
  PdfUploadField,
} from "@/components/admin-fields";
import { AdminTableFilter } from "@/components/admin-table-filter";
import { AdminInstagramPanel } from "@/components/admin-instagram-panel";
import { AdminSikondangDashboard } from "@/components/admin-sikondang-dashboard";
import { AdminSurveyExportButtons } from "@/components/admin-survey-export-buttons";
import { fetchSikondangPopulationDataset } from "@/lib/sikondang";
import {
  entries,
  services,
  articles,
  districtStats,
  summarizeDistrictStats,
  resolveOfficialDocument,
  resolveGalleryMedia,
} from "@/lib/data";
import { verifiedSurveyFilter } from "@/lib/survey";
import { bannerCategories, bannerDateInput, isBannerCategory } from "@/lib/banner-schedule";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  title: string;
  slug?: string;
  subtitle?: string | null;
  body?: string | null;
  educationHistory?: string | null;
  careerHistory?: string | null;
  organizationDuties?: string | null;
  organizationScope?: string | null;
  organizationServices?: string | null;
  organizationDocuments?: string | null;
  status?: string;
  image?: string | null;
  link?: string | null;
  value?: string | null;
  eventDate?: Date | null;
  agendaCategory?: string | null;
  agendaOrganizer?: string | null;
  agendaAudience?: string | null;
  sortOrder?: number;
  showOnHomepage?: boolean;
  bannerCategory?: string | null;
  bannerStartsAt?: Date | null;
  bannerEndsAt?: Date | null;
  bannerSchedule?: string;
  categoryId?: number | null;
  procedure?: string | null;
  duration?: string | null;
  cost?: string | null;
  requirements?: string;
  email?: string;
  role?: string;
  isActive?: boolean;
};

interface AuditLogItem {
  id: number;
  createdAt: Date;
  action: string;
  detail: string | null;
  user: { name: string } | null;
}

interface CategoryOption {
  id: number;
  name: string;
}

const errorMessages: Record<string, string> = {
  ukuran: "Ukuran berkas foto melebihi batas maksimal 8 MB. Silakan pilih foto yang lebih ringkas.",
  format: "Format berkas tidak didukung. Gunakan gambar berformat JPG, PNG, atau WebP.",
  ukuran_video: "Ukuran video melebihi batas maksimal 40 MB.",
  format_video: "Format video tidak didukung. Gunakan berkas video MP4 atau WebM.",
  ukuran_pdf: "Ukuran dokumen PDF melebihi batas maksimal 8 MB.",
  format_pdf: "Berkas yang dipilih harus berupa dokumen PDF.",
  kategori_banner: "Pilih kategori banner yang tersedia.",
  jadwal_banner: "Isi waktu mulai dan waktu berakhir untuk banner aktif. Waktu berakhir harus sesudah waktu mulai.",
  gambar_banner: "Unggah gambar sebelum mengaktifkan banner.",
  banner_hilang: "Banner yang dipilih tidak ditemukan. Muat ulang daftar banner.",
  sandi: "Kata sandi akun wajib terdiri dari minimal 12 karakter.",
  akun_sendiri: "Anda tidak dapat menonaktifkan atau menurunkan hak akses akun Admin aktif terakhir atau akun Anda sendiri.",
  pengguna_invalid: "Format alamat email atau peran pengguna tidak valid.",
  tanggal: "Format tanggal pelaksanaan tidak valid.",
  wajib: "Mohon lengkapi seluruh kolom bertanda wajib (*) sebelum menyimpan.",
  draf: "Editor hanya dapat mengubah konten berstatus draf.",
  hapus: "Gagal menghapus data dari sistem. Silakan muat ulang halaman dan coba kembali.",
  "1": "Gagal menyimpan perubahan. Periksa kembali isian formulir dan pastikan koneksi database aktif.",
};

function formatBannerSchedule(row: Row, now: Date) {
  const { bannerCategory, bannerStartsAt, bannerEndsAt, showOnHomepage, status, image } = row;
  if (status !== "PUBLISHED" || !showOnHomepage) return "Nonaktif di Beranda";
  if (!bannerStartsAt || !bannerEndsAt || !image || bannerEndsAt <= bannerStartsAt) {
    return "Gambar atau jadwal belum lengkap";
  }
  const category = bannerCategory && isBannerCategory(bannerCategory)
    ? bannerCategories[bannerCategory]
    : bannerCategories.pengumuman;
  const phase = now < bannerStartsAt ? "Terjadwal" : now < bannerEndsAt ? "Tayang" : "Selesai";
  const start = bannerDateInput(bannerStartsAt).replace("T", " ");
  const end = bannerDateInput(bannerEndsAt).replace("T", " ");
  return `${phase} · ${category} · ${start} – ${end} WIB`;
}

export default async function ModulePage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{
    edit?: string;
    ok?: string;
    error?: string;
    new?: string;
  }>;
}) {
  const { module: m } = await params;
  const q = await searchParams;
  const user = await requireUser();
  const admin = user.role !== "EDITOR";

  if (!canAccessAdminModule(user.role, m)) {
    redirect("/admin?error=akses");
  }

  // 1. Audit Log View
  if (m === "audit") {
    let logs: AuditLogItem[] = [];
    try {
      logs = await prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { user: { select: { name: true } } },
      });
    } catch {
      // Fallback
    }

    return (
      <>
        <div className="admin-page-header">
          <div>
            <div className="eyebrow">KEAMANAN &amp; RIWAYAT</div>
            <h1>Log Aktivitas Sistem</h1>
            <p>Catatan kronologis 100 aktivitas terakhir pengelola dan responden publik.</p>
          </div>
        </div>

        <div className="card table-scroll">
          <table>
            <thead>
              <tr>
                <th>Waktu Kejadian</th>
                <th>Pelaku / Akun</th>
                <th>Aksi</th>
                <th>Rincian Aktivitas</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td>{dateLabel(l.createdAt)}</td>
                  <td>
                    <strong>{l.user?.name || "Responden Publik"}</strong>
                  </td>
                  <td>
                    <span className="status-pill status-published">{l.action}</span>
                  </td>
                  <td style={{ wordBreak: "break-word" }}>{l.detail}</td>
                </tr>
              ))}
              {!logs.length && (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: "32px", color: "var(--text-muted)" }}>
                    Belum ada riwayat aktivitas yang tercatat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // 2. Survei View
  if (m === "survei") {
    const surveyData = await Promise.all([
      prisma.survey.groupBy({
        by: ["rating"],
        where: verifiedSurveyFilter,
        _count: { _all: true },
      }),
      prisma.survey.findMany({
        where: verifiedSurveyFilter,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 50,
        select: {
          id: true,
          createdAt: true,
          email: true,
          name: true,
          rating: true,
          service: true,
          comment: true,
        },
      }),
      prisma.survey.count({ where: { emailVerifiedAt: null } }),
    ]).catch((err) => {
      console.error("Failed loading survey analytics:", err);
      return null;
    });
    const [groups, recentRespondents, legacyCount] = surveyData ?? [[], [], 0] as const;
    const total = groups.reduce((sum, group) => sum + group._count._all, 0);
    const points = groups.reduce((sum, group) => sum + group.rating * group._count._all, 0);
    const average = total ? points / total : 0;

    return (
      <>
        <div className="admin-page-header">
          <div>
            <div className="eyebrow">INDEKS KEPUASAN MASYARAKAT</div>
            <h1>Hasil Survei Pelayanan</h1>
            <p>Rekap penilaian masyarakat yang telah memasukkan kode verifikasi email.</p>
          </div>
          {surveyData && total > 0 && <AdminSurveyExportButtons />}
        </div>

        {!surveyData ? (
          <p className="error-msg" role="alert">Hasil survei belum dapat dimuat. Silakan coba lagi.</p>
        ) : (
          <>
            <div className="two-grid">
              <div className="card form-card">
                <span className="eyebrow">TOTAL PENILAIAN TERVERIFIKASI</span>
                <strong className="stat-value" style={{ fontSize: "3rem" }}>
                  {total}
                </strong>
                <p style={{ fontSize: "1.08rem", fontWeight: 700, color: "var(--navy)" }}>
                  Skor Rata-Rata: {average.toFixed(2)} / 5.00
                </p>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem" }}>
                  Batas pengisian satu penilaian per alamat email per hari (WIB).
                </p>
                {legacyCount > 0 && <p>Riwayat sebelum verifikasi email memuat {legacyCount} penilaian.</p>}
              </div>

              <div className="card form-card">
                <h3>Distribusi Tingkat Kepuasan</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "8px" }}>
                  {[5, 4, 3, 2, 1].map((r) => {
                    const count = groups.find((g) => g.rating === r)?._count._all || 0;
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    return (
                      <div key={r} style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "0.88rem" }}>
                        <span style={{ width: "86px", fontWeight: 700 }}>★ {r} Bintang</span>
                        <div style={{ flex: 1, height: "9px", background: "var(--bg-alt)", borderRadius: "var(--radius-full)", overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: "100%",
                              background: "linear-gradient(90deg, #3D414B 0%, #A68B61 100%)",
                            }}
                          />
                        </div>
                        <span style={{ width: "68px", textAlign: "right", color: "var(--text-secondary)", fontWeight: 600 }}>
                          {count} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="card table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Responden &amp; Email</th>
                    <th>Layanan Dinilai</th>
                    <th>Skor</th>
                    <th>Saran / Masukan</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRespondents.map((item) => (
                    <tr key={item.id}>
                      <td>{dateLabel(item.createdAt)}</td>
                      <td>
                        <b>{item.name}</b>
                        <small>{item.email}</small>
                      </td>
                      <td>{item.service}</td>
                      <td>
                        <span className="status-pill status-published">★ {item.rating} / 5</span>
                      </td>
                      <td>{item.comment || "—"}</td>
                    </tr>
                  ))}
                  {!recentRespondents.length && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center", padding: "32px", color: "var(--text-secondary)" }}>
                        Belum ada penilaian dengan email terverifikasi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </>
    );
  }

  // 2b. Read-Only SIKONDANG API Monitoring Dashboard (Statistik Kependudukan)
  if (m === "statistik") {
    const districts = await districtStats();
    const summary = summarizeDistrictStats(districts);
    const sikondang = await fetchSikondangPopulationDataset(districts);

    return (
      <AdminSikondangDashboard
        districts={districts}
        summary={summary}
        sikondang={sikondang}
        okCode={q.ok}
        errorCode={q.error}
      />
    );
  }

  // 3. Content & Data Modules
  let rows: Row[] = [];
  let title = "";
  let fields: Record<string, string> = {};
  const draftFilter = admin ? {} : { status: "DRAFT" as const };

  if (isModule(m)) {
    fields = modules[m];
    title = fields.label;
    try {
      const list = await prisma.contentEntry.findMany({
        where: { kind: m, ...draftFilter },
        orderBy: [{ sortOrder: "asc" }, { id: "desc" }],
      });
      if (list.length > 0 || !admin || m === "banner") {
        const mapped: Row[] = list;
        if (m === "banner") {
          const now = new Date();
          rows = mapped.map((row) => ({ ...row, bannerSchedule: formatBannerSchedule(row, now) }));
        } else {
          rows =
            m === "unduhan"
              ? mapped.map((r) => resolveOfficialDocument(r))
              : m === "galeri"
                ? mapped.map((r) => resolveGalleryMedia(r))
                : mapped;
        }
      } else {
        const fallbacks = await entries(m);
        rows = fallbacks.map((f) => ({
          ...f,
          status: f.status || "PUBLISHED",
        }));
      }
    } catch {
      if (admin && m !== "banner") {
        const fallbacks = await entries(m);
        rows = fallbacks.map((f) => ({
          ...f,
          status: f.status || "PUBLISHED",
        }));
      }
    }
  } else if (m === "berita") {
    title = "Berita & Artikel";
    try {
      const list = await prisma.article.findMany({
        where: { deletedAt: null, ...draftFilter },
        orderBy: { id: "desc" },
      });
      if (list.length > 0 || !admin) {
        rows = list.map((a) => ({ ...a, subtitle: a.excerpt, body: a.content }));
      } else {
        const fallbacks = await articles();
        rows = fallbacks.map((a) => ({ ...a, subtitle: a.excerpt, body: a.content }));
      }
    } catch {
      if (admin) {
        const fallbacks = await articles();
        rows = fallbacks.map((a) => ({ ...a, subtitle: a.excerpt, body: a.content }));
      }
    }
  } else if (m === "layanan") {
    title = "Layanan Publik";
    try {
      const list = await prisma.service.findMany({
        where: { deletedAt: null },
        orderBy: { sortOrder: "asc" },
        include: { requirements: { orderBy: { sortOrder: "asc" } } },
      });
      if (list && list.length > 0) {
        rows = list.map((s) => ({
          ...s,
          title: s.name,
          body: s.description,
          requirements: s.requirements.map((r) => r.description).join("\n"),
        }));
      } else {
        const fallbacks = await services();
        rows = fallbacks.map((s) => ({
          ...s,
          title: s.name,
          body: s.description,
          requirements: s.requirements.map((r) => r.description).join("\n"),
        }));
      }
    } catch {
      const fallbacks = await services();
      rows = fallbacks.map((s) => ({
        ...s,
        title: s.name,
        body: s.description,
        requirements: s.requirements.map((r) => r.description).join("\n"),
      }));
    }
  } else if (m === "kategori") {
    title = "Kategori Berita";
    try {
      rows = (await prisma.category.findMany({ orderBy: { name: "asc" } })).map((c) => ({
        ...c,
        title: c.name,
        subtitle: c.description,
        body: c.description,
        status: "AKTIF",
      }));
    } catch {
      rows = [
        { id: 1, title: "Pelayanan", subtitle: "Seputar pelayanan publik", status: "AKTIF" },
        { id: 2, title: "Informasi Publik", subtitle: "Pengumuman & panduan masyarakat", status: "AKTIF" },
      ];
    }
  } else if (m === "pengguna") {
    title = "Manajemen Pengguna";
    try {
      rows = (
        await prisma.user.findMany({
          select: { id: true, name: true, email: true, role: true, isActive: true },
          orderBy: { id: "asc" },
        })
      ).map((u) => ({ ...u, title: u.name }));
    } catch {
      rows = [
        { id: 1, title: user.name, email: user.email, role: user.role, isActive: true },
      ];
    }
  } else {
    notFound();
  }

  const edit = q.edit ? rows.find((r) => r.id === Number(q.edit)) : undefined;
  if (q.edit && !canEditContent(user.role, edit?.status)) {
    redirect(`/admin/${m}?error=draf`);
  }
  const adding = q.new === "1" || Boolean(edit);

  let cats: CategoryOption[] = [];
  if (m === "berita") {
    try {
      cats = await prisma.category.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      });
    } catch {
      cats = [
        { id: 1, name: "Pelayanan" },
        { id: 2, name: "Informasi Publik" },
      ];
    }
  }

  const content = m !== "kategori" && m !== "pengguna";

  return (
    <>
      <div className="admin-page-header">
        <div>
          <div className="eyebrow">MANAJEMEN MODUL</div>
          <h1>{title}</h1>
          <p>{rows.length} {admin ? "data terdaftar dan dikelola pada modul ini." : "draf tersimpan."}</p>
        </div>
        {!adding && (
          <Link className="btn primary" href={`/admin/${m}?new=1`}>
            <Plus size={17} aria-hidden="true" /> {admin ? "Tambah Data Baru" : "Buat Draf"}
          </Link>
        )}
      </div>

      {q.ok && (
        <div className="cms-alert cms-alert-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            {q.ok === "deleted"
              ? "Data berhasil dihapus dan diperbarui pada portal publik."
              : admin
                ? "Perubahan data berhasil disimpan."
                : "Draf berhasil disimpan. Admin dapat meninjau dan menerbitkannya."}
          </span>
        </div>
      )}

      {q.error && (
        <div className="cms-alert cms-alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{errorMessages[q.error] || errorMessages["1"]}</span>
        </div>
      )}

      {m === "galeri" && <AdminInstagramPanel canSync={admin} />}

      {m === "pimpinan" && (
        <div className="cms-info-banner">
          <Info size={17} aria-hidden="true" />
          <span>
            Gunakan nama dan jabatan resmi (contoh: <strong>H. Budi Rustandi, S.E.</strong> — <em>Wali Kota Serang</em>, <strong>Nur Agis Aulia, S.Sos.</strong> — <em>Wakil Wali Kota Serang</em>). Pastikan status publikasi dipilih <strong>PUBLISHED</strong> agar tampil di halaman publik.
          </span>
        </div>
      )}

      {m === "kepala_dinas" && (
        <div className="cms-info-banner">
          <Info size={17} aria-hidden="true" />
          <span>
            Isi nama pejabat, jabatan, periode menjabat, biografi singkat, serta foto resmi jika tersedia. Kosongkan kolom tautan atau riwayat apabila belum ada sumber resmi agar halaman publik menampilkan placeholder yang rapi.
          </span>
        </div>
      )}

      {m === "banner" && (
        <div className="cms-info-banner">
          <Info size={17} aria-hidden="true" />
          <span>
            Banner berstatus Aktif dengan Tampilkan di Beranda dicentang tayang sesuai jadwal WIB.
            Jika jadwal selesai dan tidak ada banner lain yang sedang tayang, Beranda menampilkan banner informasi layanan Disdukcapil.
          </span>
        </div>
      )}

      {m === "profil" && (
        <div className="cms-info-banner">
          <Info size={17} aria-hidden="true" />
          <span>
            Entri urutan pertama yang dicentang <strong>Tampilkan pada Halaman Beranda Utama</strong> akan menjadi ringkasan pada bagian <em>Profil Kelembagaan</em> di Beranda. Gunakan slug <code>visi-misi</code> untuk bagian Visi &amp; Misi agar tautan menu navigasi mengarah tepat ke bagian tersebut.
          </span>
        </div>
      )}

      {m === "kontak" && (
        <div className="cms-info-banner">
          <Info size={17} aria-hidden="true" />
          <span>
            Entri kanal pengaduan atau layanan konsultasi resmi tampil sebagai kartu informasi pada halaman <strong>Kontak &amp; Layanan Pengaduan</strong>, sedangkan entri akun media sosial resmi (<em>Instagram, Facebook, TikTok, X, YouTube</em>) otomatis disinkronkan ke tautan ikon <em>Ikuti Kami</em> pada Footer portal.
          </span>
        </div>
      )}

      {/* Executive Add / Edit Form Panel */}
      {adding && (
        <form
          className="card cms-editor-card"
          action={saveContent.bind(null, m)}
        >
          <div className="cms-editor-head">
            <div>
              <span className="eyebrow">
                {edit ? "MODE PENYUNTINGAN DATA" : "PENAMBAHAN DATA BARU"}
              </span>
              <h2>
                {edit ? `Perbarui: ${edit.title}` : `Tambah ${title}`}
              </h2>
            </div>
            <Link className="btn outline sm" href={`/admin/${m}`}>
              <ArrowLeft size={15} aria-hidden="true" /> Kembali ke Daftar
            </Link>
          </div>

          <input type="hidden" name="id" value={edit?.id || 0} />

          {m !== "banner" && (
            <div className="cms-form-grid-2">
              <Field
                label={
                  fields.title ||
                  (m === "pengguna"
                    ? "Nama Lengkap Pengelola"
                    : m === "layanan"
                      ? "Nama Layanan Publik"
                      : "Judul / Nama")
                }
                name="title"
                value={edit?.title}
                required
              />

              {m !== "pengguna" ? (
                <Field
                  label="Slug URL"
                  name="slug"
                  value={edit?.slug}
                  max={191}
                  placeholder="Otomatis dibuat dari judul bila dikosongkan"
                />
              ) : (
                <Field
                  label="Alamat Email Resmi"
                  name="email"
                  type="email"
                  value={edit?.email}
                  max={191}
                  required
                />
              )}
            </div>
          )}

          {m === "pengguna" ? (
            <div className="cms-form-grid-2">
              <label className="cms-field">
                <span className="cms-field-label">
                  Kata Sandi {edit ? "(Kosongkan bila tidak diubah)" : "(Minimal 12 karakter)"}
                  {!edit && <em className="cms-req">*</em>}
                </span>
                <input
                  type="password"
                  name="password"
                  minLength={12}
                  maxLength={128}
                  required={!edit}
                  autoComplete="new-password"
                  placeholder="Minimal 12 karakter kombinasi huruf & angka"
                />
              </label>

              <label className="cms-field">
                <span className="cms-field-label">Hak Akses (Role)</span>
                <select name="role" defaultValue={edit?.role || "EDITOR"}>
                  <option value="EDITOR">EDITOR — Pengelolaan Draf Berita &amp; Galeri</option>
                  <option value="ADMIN">ADMIN — Akses Penuh Seluruh CMS</option>
                </select>
              </label>

              <label className="cms-checkbox-card">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={edit?.isActive ?? true}
                />
                <div>
                  <strong>Status Akun Aktif</strong>
                  <small>Izinkan pengguna ini masuk ke dalam panel administrator</small>
                </div>
              </label>
            </div>
          ) : (
            <>
              {m !== "banner" && (fields.subtitle || m === "berita" || fields.value || fields.eventDate) && (
                <div className="cms-form-grid-2">
                  {(fields.subtitle || m === "berita") && (
                    <>
                      <Field
                        label={fields.subtitle || "Ringkasan Singkat (Excerpt)"}
                        name="subtitle"
                        value={edit?.subtitle}
                        listId={m === "galeri" ? "gallery-category-options" : undefined}
                        placeholder={
                          m === "galeri"
                            ? "Pilih atau ketik kategori dokumentasi..."
                            : undefined
                        }
                      />
                      {m === "galeri" && (
                        <datalist id="gallery-category-options">
                          <option value="Pelayanan Tatap Muka" />
                          <option value="Pelayanan Lapangan" />
                          <option value="Perekaman KTP-el Pemula" />
                          <option value="Sosialisasi & Edukasi IKD" />
                          <option value="Kegiatan Kedinasan" />
                          <option value="Inovasi Pelayanan Publik" />
                        </datalist>
                      )}
                    </>
                  )}

                  {fields.value && (
                    <Field
                      label={fields.value}
                      name="value"
                      value={edit?.value}
                    />
                  )}

                  {fields.eventDate && (
                    <Field
                      label={fields.eventDate}
                      name="eventDate"
                      type="date"
                      value={
                        edit?.eventDate
                          ? new Intl.DateTimeFormat("sv-SE", {
                            timeZone: "Asia/Jakarta",
                          }).format(new Date(edit.eventDate))
                          : ""
                      }
                    />
                  )}

                  {m === "berita" && (
                    <label className="cms-field">
                      <span className="cms-field-label">Kategori Berita</span>
                      <select name="categoryId" defaultValue={edit?.categoryId || 0}>
                        <option value={0}>Tanpa Kategori Khusus</option>
                        {cats.map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}

              {m !== "banner" && (fields.link || m === "kepala_dinas") && (
                <Field
                  label={`${fields.link || "Tautan Sumber Profil Resmi (Opsional)"} (Gunakan /rute-lokal atau https:// untuk tautan resmi; kosongkan jika tidak ada)`}
                  name="link"
                  value={edit?.link}
                  max={500}
                />
              )}

              {m === "unduhan" && <PdfUploadField currentLink={edit?.link} />}

              {m !== "banner" && (
                <Area
                  label={
                    fields.body ||
                    (m === "layanan" ? "Deskripsi Lengkap Layanan" : "Isi / Uraian Lengkap")
                  }
                  name="body"
                  value={edit?.body}
                  rows={6}
                  required={m === "berita" || m === "layanan"}
                />
              )}

              {m === "agenda" && (
                <div className="cms-form-grid-2">
                  <Field
                    label="Kategori Agenda"
                    name="agendaCategory"
                    value={edit?.agendaCategory}
                  />
                  <Field
                    label="Penyelenggara"
                    name="agendaOrganizer"
                    value={edit?.agendaOrganizer}
                  />
                  <Area
                    label="Sasaran Peserta"
                    name="agendaAudience"
                    value={edit?.agendaAudience}
                    rows={3}
                  />
                </div>
              )}

              {(m === "pimpinan" || m === "kepala_dinas") && (
                <div className="cms-form-grid-2">
                  <Area
                    label="Riwayat Pendidikan (Satu entri per baris; kosongkan bila belum tersedia)"
                    name="educationHistory"
                    value={edit?.educationHistory}
                    rows={5}
                  />
                  <Area
                    label="Riwayat Jabatan / Karier (Satu entri per baris; kosongkan bila belum tersedia)"
                    name="careerHistory"
                    value={edit?.careerHistory}
                    rows={5}
                  />
                </div>
              )}

              {m === "organisasi" && (
                <div className="cms-form-grid-2">
                  <Area
                    label="Tugas Pokok dan Fungsi (satu entri per baris)"
                    name="organizationDuties"
                    value={edit?.organizationDuties}
                    rows={5}
                  />
                  <Area
                    label="Ruang Lingkup (satu entri per baris)"
                    name="organizationScope"
                    value={edit?.organizationScope}
                    rows={5}
                  />
                  <Area
                    label="Layanan Terkait (satu entri per baris)"
                    name="organizationServices"
                    value={edit?.organizationServices}
                    rows={5}
                    placeholder="Nama layanan atau Nama layanan | /layanan/rute"
                  />
                  <Area
                    label="Dokumen Terkait (satu entri per baris)"
                    name="organizationDocuments"
                    value={edit?.organizationDocuments}
                    rows={5}
                    placeholder="Nama dokumen atau Nama dokumen | https://..."
                  />
                </div>
              )}

              {m === "layanan" && (
                <>
                  <div className="cms-form-grid-2">
                    <Area
                      label="Alur & Prosedur Pengurusan"
                      name="procedure"
                      value={edit?.procedure}
                      rows={5}
                    />
                    <Area
                      label="Daftar Persyaratan Dokumen (Satu baris per poin persyaratan)"
                      name="requirements"
                      value={edit?.requirements}
                      rows={5}
                    />
                  </div>

                  <div className="cms-form-grid-2">
                    <Field
                      label="Waktu Penyelesaian"
                      name="duration"
                      value={edit?.duration}
                      max={150}
                      placeholder="Contoh: Sesuai standar pelayanan"
                    />
                    <Field
                      label="Ketentuan Biaya"
                      name="cost"
                      value={edit?.cost}
                      max={150}
                      placeholder="Contoh: Sesuai ketentuan peraturan perundang-undangan"
                    />
                  </div>
                </>
              )}

              {content && (
                <>
                  {moduleUsesImage(m) && (
                    <ImageUploadField
                      currentImage={edit?.image}
                      label={
                        m === "galeri"
                          ? "Foto Infografis / Sampul Poster Video (JPG, PNG, WebP • Dioptimalkan Otomatis)"
                          : m === "banner"
                            ? "Unggah Gambar Banner Beranda (JPG, PNG, WebP • Maks. 8 MB)"
                            : m === "pimpinan" || m === "kepala_dinas"
                              ? "Foto Resmi Pejabat (JPG, PNG, WebP • Maks. 8 MB)"
                              : m === "identitas"
                                ? "Logo Instansi Header (JPG, PNG, WebP • Opsional, default Lambang Kota Serang)"
                                : "Foto / Gambar Berita (JPG, PNG, WebP • Maks. 8 MB)"
                      }
                    />
                  )}
                  {m === "galeri" && <VideoUploadField currentVideo={edit?.link} />}

                  {admin ? (
                    <div className="cms-publish-box">
                      <div className="cms-form-grid-2">
                        <label className="cms-field">
                          <span className="cms-field-label">Status Publikasi</span>
                          <select name="status" defaultValue={edit?.status || (m === "banner" ? "DRAFT" : "PUBLISHED")}>
                            <option value="PUBLISHED">
                              {m === "banner" ? "Aktif — Tayang sesuai jadwal" : "PUBLISHED — Tayang langsung di portal publik"}
                            </option>
                            <option value="DRAFT">
                              DRAFT — Simpan sebagai konsep internal
                            </option>
                            <option value="ARCHIVED">
                              ARCHIVED — Nonaktifkan &amp; simpan ke arsip
                            </option>
                          </select>
                        </label>

                        {(isModule(m) || m === "layanan") && (
                          <Field
                            label="Urutan Tampilan (Angka kecil tampil lebih awal)"
                            name="sortOrder"
                            type="number"
                            value={edit?.sortOrder ?? 1}
                          />
                        )}
                      </div>

                      {m === "banner" && (
                        <div className="cms-form-grid-2">
                          <label className="cms-field">
                            <span className="cms-field-label">Kategori Banner</span>
                            <select name="bannerCategory" defaultValue={edit?.bannerCategory ?? "pengumuman"}>
                              {Object.entries(bannerCategories).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </label>
                          <Field label="Mulai Tayang (WIB)" name="bannerStartsAt" type="datetime-local" value={bannerDateInput(edit?.bannerStartsAt)} />
                          <Field label="Berakhir (WIB)" name="bannerEndsAt" type="datetime-local" value={bannerDateInput(edit?.bannerEndsAt)} />
                        </div>
                      )}

                      {isModule(m) && m !== "kontak" && m !== "identitas" && (
                        <label className="cms-checkbox-card">
                          <input
                            name="showOnHomepage"
                            type="checkbox"
                            defaultChecked={edit?.showOnHomepage ?? true}
                          />
                          <div>
                            <strong>{m === "banner" ? "Tampilkan di Beranda" : "Tampilkan pada Halaman Beranda Utama"}</strong>
                            <small>
                              {m === "banner"
                                ? "Sertakan banner ini dalam slideshow selama jadwal tayang."
                                : "Sertakan entitas ini pada ringkasan halaman depan portal Disdukcapil Kota Serang"}
                            </small>
                          </div>
                        </label>
                      )}
                    </div>
                  ) : (
                    <p className="hint">
                      Draf akan ditinjau dan diterbitkan oleh Admin.
                    </p>
                  )}
                </>
              )}
            </>
          )}

          <div className="cms-editor-actions">
            <button type="submit" className="btn primary">
              {admin ? "Simpan Perubahan Data" : "Simpan Draf"}
            </button>
            <Link className="btn outline" href={`/admin/${m}`}>
              Batal
            </Link>
          </div>
        </form>
      )}

      <AdminTableFilter rows={rows} moduleName={m} role={user.role} />
    </>
  );
}
