import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Megaphone,
  CalendarDays,
  Headphones,
  HelpCircle,
  Download,
  Landmark,
} from "lucide-react";
import {
  entries,
  services,
  articles,
  districtStats,
  summarizeDistrictStats,
  scheduledHomepageBanners,
} from "@/lib/data";
import { dateLabel, safeLink } from "@/lib/cms";
import { Hero } from "@/components/hero";
import {
  SectionTitle,
  Picture,
  Empty,
} from "@/components/public-ui";
import { DocumentDownloadLink } from "@/components/document-download-link";
import { HomeServiceTabs } from "@/components/home-service-tabs";
import { InfographicGallery } from "@/components/infographic-gallery";
import { OpdCertificatesSection } from "@/components/award-certificates-sections";
import { HomePopulationCards } from "@/components/population-stats-interactive";
import { publishedGalleryItems } from "@/lib/gallery";

export const revalidate = 30;

export default async function Home() {
  const [
    banners,
    ann,
    svc,
    leaders,
    headEntries,
    profile,
    orgUnits,
    news,
    agenda,
    gallery,
    docs,
    faq,
    contacts,
    districts,
  ] = await Promise.all([
    scheduledHomepageBanners(),
    entries("pengumuman", true),
    services(),
    entries("pimpinan", true),
    entries("kepala_dinas", true),
    entries("profil", true),
    entries("organisasi", true),
    articles(),
    entries("agenda", true),
    publishedGalleryItems(),
    entries("unduhan", true),
    entries("faq", true),
    entries("kontak", true),
    districtStats(),
  ]);
  const popSummary = summarizeDistrictStats(districts);

  // Separate Pimpinan Pemerintah Kota Serang (Wali Kota & Wakil Wali Kota)
  const waliKota =
    leaders.find(
      (x) => /wali\s*kota/i.test(x.subtitle || "") && !/wakil/i.test(x.subtitle || "")
    ) ||
    leaders.find((x) => !/kepala\s*(dinas|disdukcapil)/i.test(x.subtitle || ""));

  const wakilWaliKota =
    leaders.find((x) => /wakil.*wali\s*kota/i.test(x.subtitle || "")) ||
    leaders.find(
      (x) =>
        x.id !== waliKota?.id && !/kepala\s*(dinas|disdukcapil)/i.test(x.subtitle || "")
    );

  const cityLeaders = [
    waliKota || {
      id: -1,
      title: "H. Budi Rustandi, S.E.",
      slug: "",
      subtitle: "Wali Kota Serang",
      body: "Memimpin penyelenggaraan pemerintahan daerah dan pembinaan pelayanan publik di Kota Serang.",
      value: "Pemerintah Kota Serang",
      image: null,
    },
    wakilWaliKota || {
      id: -2,
      title: "Nur Agis Aulia, S.Sos.",
      slug: "",
      subtitle: "Wakil Wali Kota Serang",
      body: "Membantu penyelenggaraan pemerintahan daerah serta koordinasi pelayanan administrasi publik Kota Serang.",
      value: "Pemerintah Kota Serang",
      image: null,
    },
  ];

  // Separate Kepala Dinas Disdukcapil Kota Serang
  const head =
    headEntries[0] ||
    leaders.find((x) => /kepala\s*(dinas|disdukcapil)/i.test(x.subtitle || "")) ||
    null;

  const headHref = headEntries[0]
    ? `/kepala_dinas/${headEntries[0].slug}`
    : head
      ? `/pimpinan/${head.slug}`
      : "/profil#sambutan-kepala-dinas";

  return (
    <>
      {/* 1. Civic Trust Blue Hero Banner with Official Kota Serang Emblem */}
      <Hero banners={banners.slides} initialTime={banners.initialTime} nextStartsAt={banners.nextStartsAt} />

      <section className="kpi-row-section" aria-label="Statistik Kependudukan Kota Serang">
        <HomePopulationCards summary={popSummary} />
      </section>

      {/* 3. Katalog Pelayanan Publik (Instant Category Tabs + Live Filter) */}
      <section className="surface-white section">
        <div className="wrap">
          <SectionTitle
            eyebrow="PELAYANAN PUBLIK"
            title="Jenis Layanan Administrasi Kependudukan"
            description="Pilih kategori atau gunakan filter cepat untuk memeriksa persyaratan berkas, prosedur pengurusan, dan standar waktu penyelesaian."
            href="/layanan"
          />

          <HomeServiceTabs services={svc} />
        </div>
      </section>

      {/* 4. Pimpinan Pemerintah Kota Serang */}
      <section className="tint section">
        <div className="wrap">
          <SectionTitle
            eyebrow="PEMERINTAH KOTA SERANG"
            title="Pimpinan Pemerintah Kota Serang"
            description="Pimpinan daerah yang mengarahkan penyelenggaraan pemerintahan dan tata kelola pelayanan publik di Kota Serang."
            href="/pimpinan"
          />

          <div className="leader-grid">
            {cityLeaders.map((l, i) => {
              const roleLabel =
                l?.subtitle || (i === 0 ? "Wali Kota Serang" : "Wakil Wali Kota Serang");
              return (
                <article className="leader-card" key={l?.id || i}>
                  <Picture
                    src={l?.image}
                    label={l?.title || roleLabel}
                    portrait
                    badge={roleLabel}
                  />
                  <div>
                    <span className="eyebrow">{roleLabel}</span>
                    <h3>{l?.title || roleLabel}</h3>
                    <p>
                      {l?.body ||
                        l?.value ||
                        "Pemerintah Kota Serang, Provinsi Banten."}
                    </p>
                    {l?.slug && (
                      <Link
                        className="text-link"
                        href={`/pimpinan/${l.slug}`}
                        prefetch={true}
                      >
                        Lihat Profil Pejabat <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4b. Sertifikat Penghargaan Disdukcapil Kota Serang */}
      <OpdCertificatesSection />

      {/* 5. Separate Section: Sambutan Kepala Dinas Disdukcapil */}
      {head && (
        <section className="surface-white section" id="sambutan-kepala-dinas">
          <div className="wrap">
            <SectionTitle
              eyebrow="PIMPINAN INSTANSI"
              title="Sambutan Kepala Dinas Disdukcapil"
              description="Pengantar resmi Kepala Dinas Kependudukan dan Pencatatan Sipil Kota Serang."
              href="/pimpinan"
            />

            <article className="head-panel">
              <Picture
                src={head.image}
                label={head.title || "Kepala Dinas Disdukcapil Kota Serang"}
                portrait
                badge="Kepala Dinas"
              />
              <div>
                <div className="eyebrow eyebrow-gold">
                  <span className="dot" /> KEPALA DINAS DISDUKCAPIL KOTA SERANG
                </div>
                <h2>{head.title}</h2>
                <span className="head-role">
                  {head.subtitle ||
                    "Dinas Kependudukan dan Pencatatan Sipil Kota Serang"}
                </span>
                <blockquote>
                  {head.body ||
                    "Selamat datang di portal informasi resmi Dinas Kependudukan dan Pencatatan Sipil Kota Serang. Portal ini menyajikan informasi profil instansi, persyaratan dokumen, dan prosedur pelayanan bagi masyarakat."}
                </blockquote>
                <div>
                  <Link className="btn white-solid" href={headHref} prefetch={true}>
                    Profil Kepala Dinas <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </section>
      )}

      {/* 6. Profil Kelembagaan & Bidang Pelaksana (Zero Duplicate Stats Panel) */}
      <section className="tint section">
        <div className="wrap split">
          <div>
            <div className="eyebrow">
              <span className="dot" /> PROFIL KELEMBAGAAN
            </div>
            <h2>
              {profile[0]?.title ||
                "Dinas Kependudukan dan Pencatatan Sipil Kota Serang"}
            </h2>
            <p style={{ marginTop: "12px", lineHeight: 1.78 }}>
              {profile[0]?.body ||
                "Dinas Kependudukan dan Pencatatan Sipil Kota Serang menyelenggarakan urusan pemerintahan daerah di bidang pendaftaran penduduk, pencatatan sipil, dan pengelolaan informasi administrasi kependudukan."}
            </p>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "26px" }}>
              <Link className="btn primary" href="/profil" prefetch={true}>
                Baca Profil, Visi &amp; Misi <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="btn outline" href="/organisasi" prefetch={true}>
                Bagan Struktur Organisasi
              </Link>
            </div>
          </div>

          <div className="stats-panel">
            <SectionTitle
              eyebrow="STRUKTUR PELAKSANA"
              title="Bidang & Unit Kerja"
              href="/organisasi"
            />
            {orgUnits.length ? (
              <div className="org-unit-list">
                {orgUnits.slice(0, 4).map((unit) => (
                  <Link
                    key={unit.id}
                    href={`/organisasi/${unit.slug}`}
                    prefetch={true}
                    className="profile-index-item"
                  >
                    <span className="profile-index-icon" aria-hidden="true">
                      <Landmark size={17} />
                    </span>
                    <div>
                      <strong>{unit.title}</strong>
                      <small className="line-clamp-2">
                        {unit.body || unit.subtitle}
                      </small>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <Empty text="Data unit kerja belum dipublikasikan." />
            )}
          </div>
        </div>
      </section>

      {/* 7. Berita Terkini, Pengumuman Resmi & Agenda Kegiatan */}
      <section className="surface-white section">
        <div className="wrap">
          <SectionTitle
            eyebrow="PUBLIKASI & PEMBERITAHUAN"
            title="Berita Terkini, Pengumuman & Agenda"
            description="Informasi kegiatan resmi kedinasan, pemberitahuan layanan, serta jadwal pelayanan lapangan."
            href="/berita"
          />

          {news.length ? (
            <div className="three-grid">
              {news.slice(0, 3).map((n) => (
                <article className="card" key={n.id}>
                  <Picture
                    src={n.image}
                    label={n.title}
                    badge={n.category?.name || "Informasi Publik"}
                  />
                  <div className="card-body">
                    <p className="meta">
                      <span>{n.category?.name || "Berita"}</span>
                      <span aria-hidden="true">&bull;</span>
                      <span>{dateLabel(n.publishedAt)}</span>
                    </p>
                    <h3>
                      <Link href={`/berita/${n.slug}`} prefetch={true}>
                        {n.title}
                      </Link>
                    </h3>
                    <p className="line-clamp">{n.excerpt || n.content}</p>
                    <Link className="text-link" href={`/berita/${n.slug}`} prefetch={true}>
                      Baca Berita <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty text="Belum ada berita yang dipublikasikan." />
          )}

          {/* Announcements & Agenda 2-Column Editorial Panels */}
          <div className="two-grid" style={{ marginTop: "32px" }}>
            <div className="card card-body">
              <SectionTitle
                eyebrow="PEMBERITAHUAN"
                title="Pengumuman Resmi"
                href="/pengumuman"
              />
              {ann.length ? (
                ann.slice(0, 3).map((a) => (
                  <Link
                    className="row-link"
                    key={a.id}
                    href={`/pengumuman/${a.slug}`}
                    prefetch={true}
                  >
                    <Megaphone size={18} className="accent-icon" aria-hidden="true" />
                    <span>
                      {a.title}
                      {(a.subtitle || a.value) && (
                        <small>{a.subtitle || a.value}</small>
                      )}
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                ))
              ) : (
                <Empty text="Belum ada pengumuman yang dipublikasikan." />
              )}
            </div>

            <div className="card card-body">
              <SectionTitle
                eyebrow="JADWAL KEGIATAN"
                title="Agenda Pelayanan"
                href="/agenda"
              />
              {agenda.length ? (
                agenda.slice(0, 3).map((ag) => (
                  <Link
                    className="row-link"
                    key={ag.id}
                    href={`/agenda/${ag.slug}`}
                    prefetch={true}
                  >
                    <span className="agenda-date-chip" aria-hidden="true">
                      <CalendarDays size={17} />
                    </span>
                    <span>
                      {ag.title}
                      <small>
                        {ag.eventDate ? dateLabel(ag.eventDate) : "Jadwal resmi"}
                        {ag.subtitle ? ` • ${ag.subtitle}` : ""}
                      </small>
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                ))
              ) : (
                <Empty text="Belum ada agenda kegiatan yang dipublikasikan." />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Galeri Infografis, Formulir Publik & FAQ */}
      <section className="tint section">
        <div className="wrap">
          <SectionTitle
            eyebrow="DOKUMENTASI"
            title="Galeri Infografis"
            description="Publikasi dan dokumentasi Disdukcapil Kota Serang."
            href="/galeri"
          />

          <InfographicGallery items={gallery?.filter((g) => g.showOnHomepage) ?? null} />

          <div className="two-grid" style={{ marginTop: "40px" }}>
            <div className="card card-body">
              <SectionTitle
                eyebrow="DOKUMEN PUBLIK"
                title="Formulir & Standar Layanan"
                href="/unduhan"
              />
              {docs.length ? (
                docs.slice(0, 4).map((d) => {
                  const fileHref = safeLink(d.link);
                  return (
                    <div className="row-link" key={d.id}>
                      <Download size={18} className="accent-icon" aria-hidden="true" />
                      <span>
                        <Link href={`/unduhan/${d.slug}`} prefetch={true}>
                          {d.title}
                        </Link>
                        <small>{d.subtitle || d.value || "Dokumen Resmi"}</small>
                      </span>
                      {fileHref ? (
                        <DocumentDownloadLink
                          className="btn outline sm"
                          href={fileHref}
                          filename={d.slug}
                        >
                          <Download size={14} aria-hidden="true" /> Unduh PDF
                        </DocumentDownloadLink>
                      ) : (
                        <Link href={`/unduhan/${d.slug}`} prefetch={true} aria-label={d.title}>
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  );
                })
              ) : (
                <Empty text="Dokumen formulir belum tersedia." />
              )}
            </div>

            <div>
              <SectionTitle
                eyebrow="INFORMASI UMUM"
                title="Pertanyaan yang Sering Diajukan"
                href="/faq"
              />
              {faq.length ? (
                faq.slice(0, 4).map((f) => (
                  <details className="faq" key={f.id}>
                    <summary>{f.title}</summary>
                    <p>{f.body}</p>
                  </details>
                ))
              ) : (
                <Empty text="Daftar pertanyaan umum belum tersedia." />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Help & Consultation Callout */}
      <section className="help-band">
        <div className="wrap">
          <div className="help-panel">
            <div className="help-inner">
              <div className="help-copy">
                <span className="help-icon-box" aria-hidden="true">
                  <Headphones size={24} />
                </span>
                <div>
                  <div className="eyebrow">
                    <span className="dot" /> LAYANAN INFORMASI &amp; PENGADUAN
                  </div>
                  <h2>Butuh Bantuan Administrasi Kependudukan?</h2>
                  <p>
                    Apabila Anda memerlukan penjelasan lebih lanjut mengenai
                    persyaratan dokumen, prosedur pengurusan, atau ingin
                    menyampaikan masukan layanan, silakan mengakses kanal kontak
                    resmi atau mengisi survei kepuasan masyarakat.
                  </p>
                </div>
              </div>

              <div className="help-actions">
                <Link className="btn white-solid" href="/kontak" prefetch={true}>
                  Hubungi Layanan Resmi <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link className="btn outline-light" href="/survei" prefetch={true}>
                  <HelpCircle size={16} aria-hidden="true" /> Isi Survei Kepuasan
                </Link>
              </div>
            </div>

            {contacts.some(
              (c) =>
                safeLink(c.link) &&
                !/facebook|instagram|tiktok|twitter|x\.com|youtube|sosial/i.test(
                  `${c.slug} ${c.title} ${c.link || ""} ${c.value || ""}`
                )
            ) && (
                <div className="contact-links">
                  {contacts
                    .filter(
                      (c) =>
                        safeLink(c.link) &&
                        !/facebook|instagram|tiktok|twitter|x\.com|youtube|sosial/i.test(
                          `${c.slug} ${c.title} ${c.link || ""} ${c.value || ""}`
                        )
                    )
                    .slice(0, 3)
                    .map((c) => (
                      <a
                        key={c.id}
                        href={safeLink(c.link)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {c.title} <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    ))}
                </div>
              )}
          </div>
        </div>
      </section>
    </>
  );
}
