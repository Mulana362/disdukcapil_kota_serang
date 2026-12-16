import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  FileText,
  Search,
  Building2,
  Clock,
  ShieldCheck,
  CheckCircle2,
  CalendarDays,
  Download,
  Info,
  MapPin,
} from "lucide-react";
import {
  entries,
  entryBySlug,
  services,
  serviceBySlug,
  articles,
  articleBySlug,
  searchPortal,
  districtStats,
  summarizeDistrictStats,
} from "@/lib/data";
import {
  isModule,
  modules,
  dateLabel,
  safeLink,
  isVideoMedia,
  normalizeStatTab,
} from "@/lib/cms";
import {
  PageHeading,
  Picture,
  Empty,
  EntryCard,
  SectionTitle,
} from "@/components/public-ui";
import { DocumentDownloadLink } from "@/components/document-download-link";
import { ProfilTabs, InformasiTabs } from "@/components/subnav-tabs";
import { HomeServiceTabs } from "@/components/home-service-tabs";
import { ServiceApplicationLink } from "@/components/service-application-link";
import { StatistikPageExplorer } from "@/components/population-stats-interactive";
import { LeadershipProfile } from "@/components/leadership-profile";
import { LeaderCertificatesSection } from "@/components/award-certificates-sections";
import { OrganizationDetail } from "@/components/organization-detail";
import { AgendaDetail } from "@/components/agenda-detail";
import { AnnouncementDetail } from "@/components/announcement-detail";
import { fetchSikondangPopulationDataset } from "@/lib/sikondang";

export const revalidate = 30;

const titles: Record<string, string> = {
  profil: "Profil Dinas",
  pimpinan: "Pimpinan Daerah & Dinas",
  kepala_dinas: "Kepala Dinas Disdukcapil",
  organisasi: "Struktur Organisasi",
  pengumuman: "Pengumuman Resmi",
  agenda: "Agenda Kegiatan",
  galeri: "Arsip Dokumentasi",
  unduhan: "Dokumen & Formulir Publik",
  statistik: "Statistik Kependudukan",
  faq: "Tanya Jawab (FAQ)",
  kontak: "Kontak & Layanan Pengaduan",
};

interface ServiceRequirementItem {
  id: number;
  description: string;
  isRequired: boolean;
}

export default async function PublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ q?: string; tab?: string; ok?: string; error?: string }>;
}) {
  const { slug } = await params;
  const [kind, detail] = slug;
  const query = await searchParams;

  if (slug.length > 2) notFound();

  // 1. PENCARIAN PORTAL TERPADU (Instant Cached Search)
  if (kind === "pencarian" && !detail) {
    const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
    const result = q ? await searchPortal(q, titles) : [];

    return (
      <>
        <PageHeading
          title="Pencarian Informasi Portal"
          description="Telusuri jenis layanan, persyaratan berkas, berita, pengumuman, formulir, maupun profil instansi."
        />
        <section className="wrap section">
          <form action="/pencarian" className="search-strip" role="search">
            <Search size={20} aria-hidden="true" />
            <input
              name="q"
              defaultValue={q}
              aria-label="Kata kunci pencarian portal"
              placeholder="Masukkan kata kunci seperti KTP, Kartu Keluarga, Akta Kelahiran, IKD, atau Visi Misi..."
              required
              maxLength={100}
            />
            <button type="submit" className="btn primary">
              Cari Informasi
            </button>
          </form>

          {q ? (
            <div>
              <h2 style={{ marginBottom: "20px", fontSize: "1.3rem" }}>
                Ditemukan {result.length} hasil untuk &ldquo;{q}&rdquo;
              </h2>
              {result.length ? (
                <div className="card list-panel-card">
                  {result.map((r, i) => (
                    <Link className="row-link" href={r.href} key={i} prefetch={true}>
                      <FileText size={19} className="accent-icon" aria-hidden="true" />
                      <span>
                        {r.title}
                        <small style={{ color: "var(--royal-bright)", fontWeight: 600 }}>
                          {r.type}
                          {r.summary ? ` — ${r.summary}` : ""}
                        </small>
                      </span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty
                  text={`Tidak ditemukan hasil yang sesuai dengan "${q}". Coba kata kunci seperti "KTP", "Kartu Keluarga", "Akta", atau "IKD".`}
                />
              )}
            </div>
          ) : (
            <Empty text="Silakan masukkan kata kunci pencarian pada kolom di atas." />
          )}
        </section>
      </>
    );
  }

  // 2. PELAYANAN
  if (kind === "layanan") {
    if (detail) {
      const s = await serviceBySlug(detail);
      if (!s) notFound();

      return (
        <>
          <PageHeading
            title={s.name}
            description="Informasi persyaratan dokumen, tahapan prosedur, dan ketentuan standar pelayanan administrasi kependudukan."
            breadcrumbs={[
              { label: "Pelayanan", href: "/layanan" },
              { label: s.name },
            ]}
          />
          <section className="wrap section detail-grid">
            <article className="card form-card prose">
              <div className="verified-status-pill">
                <ShieldCheck size={15} aria-hidden="true" /> Standar Pelayanan Resmi Disdukcapil
              </div>

              <h2>Deskripsi Layanan</h2>
              <p>{s.description}</p>

              <h2>Persyaratan Dokumen</h2>
              {s.requirements && s.requirements.length > 0 ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    marginTop: "10px",
                  }}
                >
                  {s.requirements.map((r: ServiceRequirementItem) => (
                    <div
                      key={r.id}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "12px 14px",
                        background: "var(--bg-main)",
                        borderRadius: "var(--radius-md)",
                        border: "1px solid var(--border-light)",
                      }}
                    >
                      <CheckCircle2
                        size={17}
                        aria-hidden="true"
                        className="accent-icon"
                        style={{ marginTop: "2px", flexShrink: 0 }}
                      />
                      <span style={{ fontSize: "0.91rem", color: "var(--text-main)" }}>
                        {r.description}
                        {!r.isRequired && (
                          <small
                            style={{
                              color: "var(--text-secondary)",
                              marginLeft: "6px",
                            }}
                          >
                            (Sesuai kondisi permohonan)
                          </small>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>
                  Rincian persyaratan dapat dikonfirmasikan pada loket informasi
                  pelayanan Disdukcapil Kota Serang.
                </p>
              )}

              <h2>Prosedur Pengurusan</h2>
              <p>
                {s.procedure && /serang\s+digital/i.test(s.procedure)
                  ? s.procedure
                  : `Pengajuan layanan administrasi kependudukan diarahkan melalui portal pelayanan publik satu pintu Pemerintah Kota Serang (Serang Digital). Siapkan dokumen persyaratan pendukung di atas, kemudian tekan tombol "Ajukan Layanan" pada halaman ini untuk memeriksa ketersediaan layanan ${s.name} di portal Serang Digital serta mengikuti tahapan prosedur resmi yang tertera.`}
              </p>
            </article>

            <aside className="card form-card">
              <h3 style={{ fontSize: "1.1rem" }}>Ringkasan Ketentuan</h3>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  fontSize: "0.88rem",
                }}
              >
                <div>
                  <small style={{ color: "var(--text-secondary)", display: "block" }}>
                    Ketentuan Biaya:
                  </small>
                  <strong style={{ color: "var(--navy)" }}>
                    {s.cost || "Sesuai ketentuan peraturan perundang-undangan"}
                  </strong>
                </div>

                <div>
                  <small style={{ color: "var(--text-secondary)", display: "block" }}>
                    Waktu Penyelesaian:
                  </small>
                  <strong style={{ color: "var(--navy)" }}>
                    {s.duration || "Sesuai standar pelayanan"}
                  </strong>
                </div>

                <div>
                  <small style={{ color: "var(--text-secondary)", display: "block" }}>
                    Jam Operasional:
                  </small>
                  <strong style={{ color: "var(--navy)" }}>
                    Senin – Jumat (08:00 – 16:00 WIB)
                  </strong>
                </div>

                <div>
                  <small style={{ color: "var(--text-secondary)", display: "block" }}>
                    Unit Pelaksana:
                  </small>
                  <span style={{ color: "var(--text-main)" }}>
                    Dinas Kependudukan dan Pencatatan Sipil Kota Serang
                  </span>
                </div>
              </div>

              <div
                style={{
                  borderTop: "1px solid var(--border-light)",
                  paddingTop: "16px",
                  marginTop: "6px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <ServiceApplicationLink label="Ajukan Layanan" />
                <p className="text-sm text-[var(--text-secondary)]">
                  Pilih {s.name} jika tersedia di Serang Digital.
                </p>
                <Link className="btn outline" href="/kontak" prefetch={true} style={{ width: "100%" }}>
                  Informasi &amp; Pengaduan
                </Link>
                <Link className="btn outline" href="/unduhan" prefetch={true} style={{ width: "100%" }}>
                  <Download size={15} aria-hidden="true" /> Dokumen &amp; Formulir
                </Link>
                <Link className="btn outline" href="/layanan" prefetch={true} style={{ width: "100%" }}>
                  &larr; Kembali ke Katalog Layanan
                </Link>
              </div>
            </aside>
          </section>
        </>
      );
    }

    const list = await services();
    return (
      <>
        <PageHeading
          title="Pelayanan Administrasi Kependudukan"
          description="Daftar lengkap pelayanan pendaftaran penduduk dan pencatatan sipil beserta persyaratan dan prosedur pengurusan."
        />
        <section className="wrap section">
          <HomeServiceTabs services={list} />
        </section>
      </>
    );
  }

  // 4. BERITA
  if (kind === "berita") {
    if (detail) {
      const a = await articleBySlug(detail);
      if (!a) notFound();

      return (
        <>
          <PageHeading
            title={a.title}
            description={`${a.category?.name || "Informasi Publik"} • Dipublikasikan ${dateLabel(a.publishedAt)}`}
            breadcrumbs={[
              { label: "Informasi Publik", href: "/berita" },
              { label: "Berita", href: "/berita" },
              { label: a.title },
            ]}
          />
          <section className="wrap section">
            <InformasiTabs />
            <article className="card form-card prose article-detail">
              <Picture
                src={a.image}
                label={a.title}
                badge={a.category?.name || "Berita Dinas"}
              />
              <p style={{ fontSize: "1rem", lineHeight: 1.85 }}>{a.content}</p>
              <div
                style={{
                  marginTop: "20px",
                  paddingTop: "16px",
                  borderTop: "1px solid var(--border-light)",
                }}
              >
                <Link className="btn outline" href="/berita" prefetch={true}>
                  &larr; Kembali ke Daftar Berita
                </Link>
              </div>
            </article>
          </section>
        </>
      );
    }

    const list = await articles();
    return (
      <>
        <PageHeading
          title="Berita & Informasi Publik"
          description="Publikasi kegiatan kedinasan, sosialisasi, dan informasi terbaru mengenai administrasi kependudukan Kota Serang."
        />
        <section className="wrap section">
          <InformasiTabs />
          {list.length ? (
            <div className="three-grid">
              {list.map((a) => (
                <article className="card" key={a.id}>
                  <Picture
                    src={a.image}
                    label={a.title}
                    badge={a.category?.name || "Informasi Publik"}
                  />
                  <div className="card-body">
                    <p className="meta">
                      <span>{a.category?.name || "Berita"}</span>
                      <span aria-hidden="true">&bull;</span>
                      <span>{dateLabel(a.publishedAt)}</span>
                    </p>
                    <h3>
                      <Link href={`/berita/${a.slug}`} prefetch={true}>
                        {a.title}
                      </Link>
                    </h3>
                    <p className="line-clamp">{a.excerpt || a.content}</p>
                    <Link className="text-link" href={`/berita/${a.slug}`} prefetch={true}>
                      Baca Berita <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty text="Belum ada berita yang dipublikasikan." />
          )}
        </section>
      </>
    );
  }

  // 5. MODULAR SECTIONS
  if (!isModule(kind) || !titles[kind]) notFound();
  const pageTitle = titles[kind] || modules[kind].label;

  // Single Item Detail (Cached Fast Lookup)
  if (detail) {
    const e = await entryBySlug(kind, detail);
    if (!e) notFound();
    if (kind === "pengumuman" && detail.length > 0) {
      return (
        <>
          <PageHeading
            title={e.title}
            description={e.subtitle || "Pengumuman Resmi Disdukcapil Kota Serang"}
            breadcrumbs={[
              { label: pageTitle, href: "/pengumuman" },
              { label: e.title },
            ]}
          />
          <AnnouncementDetail entry={e} />
        </>
      );
    }
    if (kind === "agenda") {
      return (
        <>
          <PageHeading title={e.title} breadcrumbs={[{ label: pageTitle, href: "/agenda" }]} />
          <AgendaDetail entry={e} />
        </>
      );
    }
    if (kind === "organisasi") {
      return (
        <>
          <PageHeading title={e.title} description={e.subtitle || undefined} breadcrumbs={[
            { label: pageTitle, href: "/organisasi" }, { label: e.title },
          ]} />
          <section className="wrap section">
            <ProfilTabs />
            <OrganizationDetail entry={e} />
          </section>
        </>
      );
    }
    if (kind === "kepala_dinas" && detail.length > 0) {
      return (
        <>
          <PageHeading
            title="Profil Kepala Dinas Disdukcapil"
            description={e.subtitle || "Dinas Kependudukan dan Pencatatan Sipil Kota Serang"}
            breadcrumbs={[
              { label: "Pimpinan Daerah & Dinas", href: "/pimpinan" },
              { label: e.title },
            ]}
          />
          <section className="wrap section">
            <ProfilTabs />
            <LeadershipProfile entry={e} />
          </section>
        </>
      );
    }
    if (kind === "pimpinan" && (detail === "wali-kota-serang" || detail === "wakil-wali-kota-serang"
      || /^(wakil\s+)?wali\s*kota\b/i.test(e.subtitle?.trim() || ""))) {
      return (
        <>
          <PageHeading
            title={`Profil ${e.subtitle || "Pimpinan Daerah"}`}
            breadcrumbs={[{ label: pageTitle, href: "/pimpinan" }, { label: e.title }]}
          />
          <section className="wrap section">
            <ProfilTabs />
            <LeadershipProfile entry={e} />
            <LeaderCertificatesSection
              slug={detail}
              subtitle={e.subtitle}
              title={e.title}
            />
          </section>
        </>
      );
    }
    const relatedHref = safeLink(e.link);

    return (
      <>
        <PageHeading
          title={e.title}
          description={e.subtitle || undefined}
          breadcrumbs={[
            { label: pageTitle, href: kind === "kepala_dinas" ? "/pimpinan" : `/${kind}` },
            { label: e.title },
          ]}
        />
        <section className="wrap section">
          {["profil", "pimpinan", "kepala_dinas", "organisasi"].includes(kind) ? (
            <ProfilTabs />
          ) : (
            <InformasiTabs />
          )}

          <article className="card form-card prose article-detail">
            {kind === "galeri" && isVideoMedia(relatedHref) ? (
              <div className="gallery-detail-video-wrap">
                <video
                  src={relatedHref}
                  poster={safeLink(e.image)}
                  controls
                  playsInline
                  preload="metadata"
                  className="gallery-detail-video"
                />
              </div>
            ) : kind === "galeri" && safeLink(e.image) ? (
              <div
                style={{
                  maxWidth: "460px",
                  margin: "0 auto 18px",
                  padding: "10px",
                  background: "#f3f1ec",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-light)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={safeLink(e.image)}
                  alt={e.title}
                  style={{
                    display: "block",
                    width: "100%",
                    height: "auto",
                    maxHeight: "76dvh",
                    objectFit: "contain",
                    borderRadius: "6px",
                  }}
                />
              </div>
            ) : (
              ["pimpinan", "kepala_dinas", "galeri"].includes(kind) && (
                <Picture
                  src={e.image}
                  label={e.title}
                  portrait={kind !== "galeri"}
                  badge={e.subtitle || pageTitle}
                />
              )
            )}

            {(e.eventDate || e.value) && (
              <div className="entry-value-pill" style={{ width: "fit-content" }}>
                {e.eventDate && (
                  <span>
                    <CalendarDays
                      size={14}
                      aria-hidden="true"
                      style={{ display: "inline", verticalAlign: "middle" }}
                    />{" "}
                    {dateLabel(e.eventDate)}
                  </span>
                )}
                {e.value && <span>{e.eventDate ? `• ${e.value}` : e.value}</span>}
              </div>
            )}

            <p style={{ fontSize: "1rem", lineHeight: 1.85 }}>
              {e.body || "Keterangan tambahan belum tersedia."}
            </p>

            {relatedHref && !(kind === "galeri" && isVideoMedia(relatedHref)) && (
              <div style={{ marginTop: "12px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {kind === "unduhan" ? (
                  <>
                    <DocumentDownloadLink
                      className="btn primary"
                      href={relatedHref}
                      filename={e.slug}
                    >
                      <Download size={15} aria-hidden="true" /> Unduh Dokumen PDF
                    </DocumentDownloadLink>
                    {relatedHref.startsWith("/") && (
                      <a
                        className="btn outline"
                        href={
                          relatedHref.startsWith("/media/")
                            ? `${relatedHref}?preview=1`
                            : relatedHref
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Buka Pratinjau PDF <ArrowRight size={15} aria-hidden="true" />
                      </a>
                    )}
                  </>
                ) : (
                  <a
                    className="btn primary"
                    href={relatedHref}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Buka Tautan Terkait <ArrowRight size={15} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
            {kind === "unduhan" && !relatedHref && <p>Dokumen PDF belum tersedia.</p>}

            <div
              style={{
                marginTop: "20px",
                paddingTop: "16px",
                borderTop: "1px solid var(--border-light)",
              }}
            >
              <Link
                className="btn outline"
                prefetch={true}
                href={kind === "kepala_dinas" ? "/pimpinan" : `/${kind}`}
              >
                &larr; Kembali ke {kind === "kepala_dinas" ? "Pimpinan Daerah & Dinas" : pageTitle}
              </Link>
            </div>
          </article>
        </section>
      </>
    );
  }

  // List View of Module
  const [list, headList, districts] = await Promise.all([
    entries(kind),
    kind === "profil" || kind === "pimpinan" ? entries("kepala_dinas") : Promise.resolve([]),
    kind === "statistik" ? districtStats() : Promise.resolve([]),
  ]);
  const sikondangDataset =
    kind === "statistik" ? await fetchSikondangPopulationDataset(districts) : undefined;

  const isProfileCategory = ["profil", "pimpinan", "kepala_dinas", "organisasi"].includes(kind);
  const isInfoCategory = [
    "pengumuman",
    "agenda",
    "galeri",
    "statistik",
    "unduhan",
    "faq",
  ].includes(kind);

  return (
    <>
      <PageHeading
        title={pageTitle}
        description={
          kind === "profil"
            ? "Informasi kelembagaan, sejarah singkat, visi dan misi, tugas pokok dan fungsi, serta sambutan Kepala Dinas."
            : kind === "pimpinan"
              ? "Susunan Pimpinan Pemerintah Kota Serang serta Pimpinan Dinas Kependudukan dan Pencatatan Sipil."
              : kind === "organisasi"
                ? "Susunan bidang dan unit pelaksana tugas di lingkungan Dinas Kependudukan dan Pencatatan Sipil Kota Serang."
                : kind === "kontak"
                  ? "Kanal informasi, konsultasi, dan pengaduan pelayanan administrasi kependudukan Kota Serang."
                  : undefined
        }
      />

      <section className="wrap section">
        {isProfileCategory && <ProfilTabs />}
        {isInfoCategory && <InformasiTabs />}

        {kind === "profil" ? (
          <div className="profil-editorial-stack">
            {list.map((item, idx) => (
              <article
                id={item.slug}
                key={item.id}
                className={`profil-feature-card ${idx === 1 ? "accent-teal" : idx === 3 ? "accent-gold" : ""
                  }`}
              >
                <div className="eyebrow">
                  <span className="dot" /> {item.subtitle || "Profil Instansi"}
                </div>
                <h2>{item.title}</h2>
                <p>{item.body}</p>
              </article>
            ))}

            {headList[0] && (
              <div id="sambutan-kepala-dinas" style={{ marginTop: "12px" }}>
                <article className="head-panel">
                  <Picture
                    src={headList[0].image}
                    label={headList[0].title}
                    portrait
                    badge="Kepala Dinas"
                  />
                  <div>
                    <div className="eyebrow eyebrow-gold">
                      <span className="dot" /> SAMBUTAN KEPALA DINAS
                    </div>
                    <h2>{headList[0].title}</h2>
                    <span className="head-role">
                      {headList[0].subtitle ||
                        "Kepala Dinas Disdukcapil Kota Serang"}
                    </span>
                    <blockquote>{headList[0].body}</blockquote>
                  </div>
                </article>
              </div>
            )}
          </div>
        ) : kind === "pimpinan" ? (() => {
          const cityList = list.filter(
            (x) => !/kepala\s*(dinas|disdukcapil)/i.test(x.subtitle || "")
          );
          const resolvedHead =
            headList[0] ||
            list.find((x) => /kepala\s*(dinas|disdukcapil)/i.test(x.subtitle || "")) ||
            null;
          const resolvedHeadHref = headList[0]
            ? `/kepala_dinas/${headList[0].slug}`
            : resolvedHead
              ? `/pimpinan/${resolvedHead.slug}`
              : "/profil";

          return (
            <div>
              <SectionTitle
                eyebrow="PEMERINTAH KOTA SERANG"
                title="Wali Kota dan Wakil Wali Kota Serang"
                description="Pimpinan daerah Pemerintah Kota Serang."
              />
              {cityList.length ? (
                <div className="leader-grid">
                  {cityList.map((l) => (
                    <article className="leader-card" key={l.id}>
                      <Picture
                        src={l.image}
                        label={l.title}
                        portrait
                        badge={l.subtitle || "Pimpinan Daerah"}
                      />
                      <div>
                        <span className="eyebrow">
                          {l.subtitle || "Pimpinan Daerah"}
                        </span>
                        <h3>{l.title}</h3>
                        <p>{l.body || l.value}</p>
                        <Link className="text-link" href={`/pimpinan/${l.slug}`} prefetch={true}>
                          Lihat Profil Pejabat <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <Empty text="Data pimpinan daerah belum dipublikasikan." />
              )}

              {resolvedHead && (
                <div style={{ marginTop: "56px" }}>
                  <SectionTitle
                    eyebrow="PIMPINAN INSTANSI"
                    title="Kepala Dinas Disdukcapil Kota Serang"
                    description="Pimpinan satuan kerja pelaksana urusan administrasi kependudukan dan pencatatan sipil."
                  />
                  <article className="head-panel">
                    <Picture
                      src={resolvedHead.image}
                      label={resolvedHead.title}
                      portrait
                      badge="Kepala Dinas"
                    />
                    <div>
                      <div className="eyebrow eyebrow-gold">
                        <span className="dot" /> KEPALA DINAS DISDUKCAPIL
                      </div>
                      <h2>{resolvedHead.title}</h2>
                      <span className="head-role">
                        {resolvedHead.subtitle ||
                          "Kepala Dinas Disdukcapil Kota Serang"}
                      </span>
                      <blockquote>{resolvedHead.body}</blockquote>
                      <div>
                        <Link className="btn white-solid" href={resolvedHeadHref} prefetch={true}>
                          Profil Lengkap <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </div>
              )}
            </div>
          );
        })() : kind === "kontak" ? (
          <div>
            <div className="contact-grid">
              <div className="card form-card">
                <div className="eyebrow">
                  <span className="dot" /> KANAL PELAYANAN RESMI
                </div>
                <h2>Informasi Layanan &amp; Pengaduan</h2>
                <p>
                  Gunakan kanal resmi Dinas Kependudukan dan Pencatatan Sipil
                  Pemerintah Kota Serang untuk memperoleh informasi persyaratan
                  dokumen atau menyampaikan pengaduan pelayanan.
                </p>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    marginTop: "8px",
                  }}
                >
                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <Building2
                      className="accent-icon"
                      size={19}
                      aria-hidden="true"
                      style={{ marginTop: "3px", flexShrink: 0 }}
                    />
                    <div>
                      <strong style={{ color: "var(--navy)" }}>Instansi:</strong>
                      <p style={{ margin: "2px 0 0" }}>
                        Dinas Kependudukan dan Pencatatan Sipil Pemerintah Kota
                        Serang, Provinsi Banten
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <Clock
                      className="accent-icon"
                      size={19}
                      aria-hidden="true"
                      style={{ marginTop: "3px", flexShrink: 0 }}
                    />
                    <div>
                      <strong style={{ color: "var(--navy)" }}>
                        Jam Operasional:
                      </strong>
                      <p style={{ margin: "2px 0 0" }}>
                        Senin – Jumat, pukul 08:00 – 16:00 WIB (Sabtu, Minggu,
                        dan Hari Libur Nasional tutup).
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <MapPin
                      className="accent-icon"
                      size={19}
                      aria-hidden="true"
                      style={{ marginTop: "3px", flexShrink: 0 }}
                    />
                    <div>
                      <strong style={{ color: "var(--navy)" }}>
                        Alamat Kantor Pelayanan:
                      </strong>
                      <p style={{ margin: "2px 0 0" }}>
                        Jl. Jend. Sudirman No.5, Sumurpecung, Kec. Serang, Kota
                        Serang, Banten 42118
                      </p>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: "18px", display: "flex", flexWrap: "wrap", gap: "10px" }}>
                  <ServiceApplicationLink label="Ajukan Layanan via Serang Digital" />
                </div>
              </div>

              <aside className="security-notice-card">
                <div className="eyebrow eyebrow-gold">
                  <Info size={14} aria-hidden="true" /> PERLINDUNGAN DATA PRIBADI
                </div>
                <h3>Jaga Kerahasiaan Data Kependudukan</h3>
                <p style={{ fontSize: "0.9rem", lineHeight: 1.7 }}>
                  Jaga kerahasiaan Nomor Induk Kependudukan (NIK), data Kartu
                  Keluarga, serta kode PIN atau verifikasi Identitas Kependudukan
                  Digital (IKD). Pastikan pengurusan dokumen hanya dilakukan
                  melalui loket dan kanal resmi Disdukcapil Kota Serang.
                </p>
                <div style={{ marginTop: "8px" }}>
                  <Link className="btn white-solid" href="/survei" prefetch={true}>
                    Isi Survei Kepuasan Masyarakat <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </aside>
            </div>

            <div className="contact-map-card card">
              <div className="contact-map-head">
                <div>
                  <div className="eyebrow">
                    <span className="dot" /> PETA LOKASI PELAYANAN
                  </div>
                  <h3>Lokasi Kantor Disdukcapil Kota Serang</h3>
                </div>
                <a
                  className="btn outline sm"
                  href="https://www.google.com/maps/search/?api=1&query=Dinas+Kependudukan+dan+Pencatatan+Sipil+Kota+Serang"
                  target="_blank"
                  rel="noreferrer"
                >
                  Buka di Google Maps <ArrowRight size={14} aria-hidden="true" />
                </a>
              </div>
              <div className="contact-map-embed">
                <iframe
                  title="Peta Lokasi Kantor Disdukcapil Kota Serang"
                  src="https://maps.google.com/maps?q=Dinas+Kependudukan+dan+Pencatatan+Sipil+Kota+Serang&hl=id&z=15&output=embed"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>

            {list.filter(
              (c) =>
                !/facebook|instagram|tiktok|twitter|x\.com|youtube|sosial/i.test(
                  `${c.slug} ${c.title} ${c.value || ""}`
                )
            ).length > 0 && (
                <div className="two-grid">
                  {list
                    .filter(
                      (c) =>
                        !/facebook|instagram|tiktok|twitter|x\.com|youtube|sosial/i.test(
                          `${c.slug} ${c.title} ${c.value || ""}`
                        )
                    )
                    .map((c) => (
                      <EntryCard entry={c} kind="kontak" key={c.id} />
                    ))}
                </div>
              )}
          </div>
        ) : list.length ? (
          kind === "faq" ? (
            <div className="faq-list">
              {list.map((f) => (
                <details className="faq" key={f.id}>
                  <summary>{f.title}</summary>
                  <p>{f.body}</p>
                </details>
              ))}
            </div>
          ) : kind === "unduhan" ? (
            <div className="card list-panel-card">
              {list.map((d) => {
                const fileHref = safeLink(d.link);
                return (
                  <div className="row-link" key={d.id}>
                    <Download size={20} className="accent-icon" aria-hidden="true" />
                    <span>
                      <Link href={`/unduhan/${d.slug}`} prefetch={true}>
                        {d.title}
                      </Link>
                      <small>
                        {d.subtitle ||
                          d.body ||
                          "Formulir Resmi Administrasi Kependudukan"}
                        {d.value ? ` • ${d.value}` : ""}
                      </small>
                    </span>
                    {fileHref ? (
                      <DocumentDownloadLink
                        className="btn primary sm"
                        href={fileHref}
                        filename={d.slug}
                      >
                        <Download size={14} aria-hidden="true" /> Unduh PDF
                      </DocumentDownloadLink>
                    ) : (
                      <Link className="btn outline sm" href={`/unduhan/${d.slug}`} prefetch={true}>
                        Lihat Keterangan
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          ) : kind === "statistik" ? (
            <StatistikPageExplorer
              districts={districts}
              summary={summarizeDistrictStats(districts)}
              initialTab={normalizeStatTab(query.tab)}
              sikondang={sikondangDataset}
            />
          ) : kind === "organisasi" ? (
            <div className="two-grid">
              {list.map((e) => (
                <EntryCard entry={e} kind={kind} key={e.id} />
              ))}
            </div>
          ) : (
            <div className="three-grid">
              {list.map((e) => (
                <EntryCard entry={e} kind={kind} key={e.id} />
              ))}
            </div>
          )
        ) : (
          <Empty
            text={`Belum ada data ${pageTitle.toLowerCase()} yang dipublikasikan.`}
          />
        )}
      </section>
    </>
  );
}
