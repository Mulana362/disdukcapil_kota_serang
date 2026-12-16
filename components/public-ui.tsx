import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ArrowRight,
  UserRound,
  FileText,
  CalendarDays,
  Clock,
  Download,
  Newspaper,
  FolderOpen,
  MapPin,
} from "lucide-react";
import { safeLink, dateLabel } from "@/lib/cms";
import { DocumentDownloadLink } from "./document-download-link";

export function SectionTitle({
  eyebrow,
  title,
  description,
  href,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
}) {
  return (
    <div className="section-title">
      <div>
        <div className="eyebrow">
          <span className="dot" />
          {eyebrow}
        </div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {href && (
        <Link className="text-link" href={href}>
          Lihat semua <ArrowUpRight size={16} />
        </Link>
      )}
    </div>
  );
}

export function Picture({
  src,
  label,
  portrait = false,
  badge,
}: {
  src?: string | null;
  label: string;
  portrait?: boolean;
  badge?: string;
}) {
  const validSrc = safeLink(src);

  if (validSrc) {
    return (
      <div className={portrait ? "picture portrait has-image" : "picture has-image"}>
        <Image
          unoptimized
          src={validSrc}
          alt={label}
          fill
          sizes={portrait ? "(max-width: 780px) 100vw, 320px" : "(max-width: 780px) 100vw, 440px"}
          className="picture-real-img"
        />
        {badge && <span className="picture-floating-badge">{badge}</span>}
      </div>
    );
  }

  return (
    <div
      className={portrait ? "picture portrait" : "picture"}
      role="img"
      aria-label={label}
    >
      <div className="placeholder">
        {badge && <div className="placeholder-badge">{badge}</div>}
        <div className="placeholder-emblem" aria-hidden="true">
          {portrait ? (
            <UserRound size={32} strokeWidth={1.6} />
          ) : badge && /galeri|dokumentasi/i.test(badge) ? (
            <FolderOpen size={24} strokeWidth={1.6} />
          ) : (
            <Newspaper size={24} strokeWidth={1.6} />
          )}
        </div>
        <span>
          {portrait
            ? "Profil Pejabat Resmi"
            : badge || "Publikasi Disdukcapil Kota Serang"}
        </span>
      </div>
    </div>
  );
}

export function Empty({
  text = "Informasi belum dipublikasikan.",
}: {
  text?: string;
}) {
  return (
    <div className="empty">
      <FileText size={26} className="accent-icon" />
      <p>{text}</p>
    </div>
  );
}

export function PageHeading({
  title,
  description,
  breadcrumbs,
}: {
  title: string;
  description?: string;
  breadcrumbs?: { label: string; href?: string }[];
}) {
  return (
    <section className="page-heading">
      <div className="wrap">
        <div className="page-heading-inner page-heading-fullphoto">
          <Image
            unoptimized
            src="/images/banner-gedung-serang.jpg"
            alt="Gedung Sekretariat Daerah Pemerintah Kota Serang"
            fill
            sizes="(max-width: 1280px) 100vw, 1240px"
            className="page-heading-bg-img"
            priority
          />
          <div className="page-heading-scrim" aria-hidden="true" />

          <div className="page-heading-copy">
            <nav aria-label="Breadcrumb" className="page-heading-breadcrumbs">
              <Link href="/">Beranda</Link>
              {breadcrumbs ? (
                breadcrumbs.map((b, i) => (
                  <span key={i}>
                    {" / "}
                    {b.href ? <Link href={b.href}>{b.label}</Link> : b.label}
                  </span>
                ))
              ) : (
                <span>
                  {" / "}
                  {title}
                </span>
              )}
            </nav>
            <h1>{title}</h1>
            {description && <p>{description}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

export function EntryCard({
  entry,
  kind,
}: {
  entry: {
    title: string;
    subtitle: string | null;
    body: string | null;
    image: string | null;
    slug: string;
    value: string | null;
    eventDate: Date | null;
    link: string | null;
  };
  kind: string;
}) {
  const link = safeLink(entry.link);
  const showVisual = ["galeri", "pimpinan", "kepala_dinas"].includes(kind);

  return (
    <article className="card entry-card">
      {showVisual && (
        <Picture
          src={entry.image}
          label={entry.title}
          portrait={kind !== "galeri"}
          badge={
            kind === "galeri"
              ? entry.subtitle || "Dokumentasi Kegiatan"
              : entry.subtitle || "Pimpinan"
          }
        />
      )}

      <div className="card-body">
        {entry.eventDate && (
          <p className="meta">
            <CalendarDays size={13} />
            {dateLabel(entry.eventDate)}
          </p>
        )}

        {entry.subtitle && <p className="meta">{entry.subtitle}</p>}

        <h3>{entry.title}</h3>

        {entry.value && (
          <div className="entry-value-pill">
            {kind === "statistik" ? (
              <span className="stat-value" style={{ margin: 0, fontSize: "1.2rem" }}>
                {entry.value}
              </span>
            ) : (
              entry.value
            )}
          </div>
        )}

        {entry.body && <p className="line-clamp">{entry.body}</p>}

        <div className="entry-card-footer">
          {kind === "unduhan" ? (
            link ? (
              <DocumentDownloadLink className="text-link" href={link}>
                <Download size={15} /> Unduh Formulir / Dokumen
              </DocumentDownloadLink>
            ) : (
              <Link className="text-link" href={`/${kind}/${entry.slug}`}>
                <FileText size={15} /> Lihat Keterangan Formulir
              </Link>
            )
          ) : (
            <Link className="text-link" href={`/${kind}/${entry.slug}`}>
              Selengkapnya <ArrowRight size={15} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export interface ContactSocialItem {
  title: string;
  subtitle?: string | null;
  link?: string | null;
  slug?: string;
}

export interface ResolvedSocialChannel {
  key: "facebook" | "instagram" | "tiktok" | "x" | "youtube";
  name: string;
  handle: string;
  description: string;
  href: string;
}

const defaultSocialChannels: ResolvedSocialChannel[] = [
  {
    key: "facebook",
    name: "Facebook",
    handle: "Disdukcapil Kota Serang",
    description: "Informasi kegiatan dan layanan masyarakat",
    href: "https://www.facebook.com/disdukcapilkotaserang",
  },
  {
    key: "instagram",
    name: "Instagram",
    handle: "@disdukcapilkotaserang",
    description: "Publikasi pengumuman, infografis, dan edukasi",
    href: "https://www.instagram.com/disdukcapilkotaserang",
  },
  {
    key: "tiktok",
    name: "TikTok",
    handle: "@disdukcapilkotaserang",
    description: "Video singkat edukasi layanan adminduk",
    href: "https://www.tiktok.com/@disdukcapilkotaserang",
  },
  {
    key: "x",
    name: "X (Twitter)",
    handle: "@dukcapilserang",
    description: "Pembaruan cepat informasi layanan publik",
    href: "https://x.com/dukcapilserang",
  },
  {
    key: "youtube",
    name: "YouTube",
    handle: "Disdukcapil Kota Serang",
    description: "Dokumentasi sosialisasi dan panduan layanan",
    href: "https://www.youtube.com/@disdukcapilkotaserang",
  },
];

export function resolveSocialChannels(
  contact: ContactSocialItem[] = []
): ResolvedSocialChannel[] {
  return defaultSocialChannels.map((ch) => {
    const match = contact.find((item) => {
      const hay = `${item.slug || ""} ${item.title || ""} ${item.link || ""}`.toLowerCase();
      if (ch.key === "facebook") return hay.includes("facebook") || hay.includes("fb.com");
      if (ch.key === "instagram") return hay.includes("instagram");
      if (ch.key === "tiktok") return hay.includes("tiktok");
      if (ch.key === "x") {
        return (
          hay.includes("twitter") ||
          hay.includes("x.com") ||
          /\bx\b/.test(hay)
        );
      }
      if (ch.key === "youtube") return hay.includes("youtube") || hay.includes("youtu.be");
      return false;
    });

    const validHref = safeLink(match?.link);
    return {
      ...ch,
      handle: match?.subtitle || ch.handle,
      href: validHref && validHref !== "#" ? validHref : ch.href,
    };
  });
}

export function SocialBrandIcon({
  brand,
  size = 40,
}: {
  brand: ResolvedSocialChannel["key"];
  size?: number;
}) {
  if (brand === "facebook") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        <rect width="44" height="44" rx="9" fill="#1877F2" />
        <path
          d="M28.6 28.2L29.5 22.4H24V18.6C24 17 24.8 15.5 27.3 15.5H29.8V10.6C29.8 10.6 27.5 10.2 25.4 10.2C20.9 10.2 18 12.9 18 17.9V22.4H13V28.2H18V44H24V28.2H28.6Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (brand === "instagram") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient
            id="ig-grad-a"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(12 45) rotate(-55) scale(48)"
          >
            <stop offset="0%" stopColor="#FEDA75" />
            <stop offset="28%" stopColor="#FA7E1E" />
            <stop offset="58%" stopColor="#D62976" />
            <stop offset="82%" stopColor="#962FBF" />
            <stop offset="100%" stopColor="#4F5BD5" />
          </radialGradient>
        </defs>
        <rect width="44" height="44" rx="9.5" fill="url(#ig-grad-a)" />
        <rect
          x="8.5"
          y="8.5"
          width="27"
          height="27"
          rx="7.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
        />
        <circle
          cx="22"
          cy="22"
          r="6.3"
          stroke="#FFFFFF"
          strokeWidth="2.8"
        />
        <circle cx="30" cy="14" r="1.9" fill="#FFFFFF" />
      </svg>
    );
  }

  if (brand === "tiktok") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        <rect width="44" height="44" rx="9" fill="#121212" />
        <path
          d="M26.6 10.5H22.8V26.4C22.8 28.4 21.2 30 19.2 30C17.2 30 15.6 28.4 15.6 26.4C15.6 24.5 17.1 22.9 19 22.8V18.9C15 19 11.8 22.3 11.8 26.4C11.8 30.5 15.1 33.8 19.2 33.8C23.3 33.8 26.6 30.5 26.6 26.4V18.2C28.2 19.4 30.2 20.1 32.3 20.1V16.3C29.3 16.1 26.9 13.6 26.6 10.5Z"
          fill="#25F4EE"
          transform="translate(-1.3 -1)"
        />
        <path
          d="M26.6 10.5H22.8V26.4C22.8 28.4 21.2 30 19.2 30C17.2 30 15.6 28.4 15.6 26.4C15.6 24.5 17.1 22.9 19 22.8V18.9C15 19 11.8 22.3 11.8 26.4C11.8 30.5 15.1 33.8 19.2 33.8C23.3 33.8 26.6 30.5 26.6 26.4V18.2C28.2 19.4 30.2 20.1 32.3 20.1V16.3C29.3 16.1 26.9 13.6 26.6 10.5Z"
          fill="#FE2C55"
          transform="translate(1.3 1)"
        />
        <path
          d="M26.6 10.5H22.8V26.4C22.8 28.4 21.2 30 19.2 30C17.2 30 15.6 28.4 15.6 26.4C15.6 24.5 17.1 22.9 19 22.8V18.9C15 19 11.8 22.3 11.8 26.4C11.8 30.5 15.1 33.8 19.2 33.8C23.3 33.8 26.6 30.5 26.6 26.4V18.2C28.2 19.4 30.2 20.1 32.3 20.1V16.3C29.3 16.1 26.9 13.6 26.6 10.5Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (brand === "x") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        <rect width="44" height="44" rx="9" fill="#000000" />
        <path
          d="M24.2 20.1L32.4 10.8H30.4L23.3 18.9L17.6 10.8H11L19.6 23.1L11 33H13L20.5 24.4L26.5 33H33.1L24.2 20.1ZM21.5 23.3L20.6 22L13.7 12.3H16.7L22.3 20.2L23.2 21.5L30.4 31.6H27.4L21.5 23.3Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  return (
    <svg
      width={Math.round(size * 1.12)}
      height={size}
      viewBox="0 0 50 44"
      fill="none"
      aria-hidden="true"
    >
      <rect x="1" y="5" width="48" height="34" rx="9" fill="#FF0000" />
      <path d="M20 15.2L32.5 22L20 28.8V15.2Z" fill="#FFFFFF" />
    </svg>
  );
}

export function SocialMediaIconsRow({
  contact = [],
  size = 40,
}: {
  contact?: ContactSocialItem[];
  size?: number;
}) {
  const channels = resolveSocialChannels(contact);

  return (
    <div className="social-brand-row" role="list" aria-label="Media sosial resmi Disdukcapil Kota Serang">
      {channels.map((ch) => (
        <a
          key={ch.key}
          href={ch.href}
          target="_blank"
          rel="noreferrer"
          role="listitem"
          className="social-brand-btn"
          aria-label={`${ch.name} (${ch.handle})`}
          title={`${ch.name} — ${ch.handle}`}
        >
          <SocialBrandIcon brand={ch.key} size={size} />
        </a>
      ))}
    </div>
  );
}

export function SocialMediaCardsGrid({
  contact = [],
}: {
  contact?: ContactSocialItem[];
}) {
  const channels = resolveSocialChannels(contact);

  return (
    <div className="social-service-grid">
      {channels.map((ch) => (
        <a
          key={ch.key}
          href={ch.href}
          target="_blank"
          rel="noreferrer"
          className="social-service-card"
        >
          <span className="social-service-icon" aria-hidden="true">
            <SocialBrandIcon brand={ch.key} size={46} />
          </span>
          <b className="social-service-title">{ch.name}</b>
          <span className="social-service-handle">{ch.handle}</span>
          <small className="social-service-desc">{ch.description}</small>
        </a>
      ))}
    </div>
  );
}

export function StatVectorIllustration({
  slug = "",
  title = "",
  index = 0,
  size = 46,
}: {
  slug?: string | null;
  title?: string | null;
  index?: number;
  size?: number;
}) {
  const hay = `${slug || ""} ${title || ""}`.toLowerCase();

  // 1. Layanan Pendaftaran Penduduk — Stacked Population ID Cards + Verified Citizen (Graphite & Champagne)
  if (
    hay.includes("pendaftaran") ||
    hay.includes("penduduk") ||
    (!hay && index % 4 === 0)
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 56 56"
        fill="none"
        aria-hidden="true"
        className="kpi-illus-svg"
      >
        <rect
          x="10"
          y="8"
          width="38"
          height="26"
          rx="6"
          transform="rotate(6 10 8)"
          fill="#DFC79B"
        />
        <rect x="6" y="15" width="42" height="29" rx="6.5" fill="#3D414B" />
        <path
          d="M6 21.5C6 17.9101 8.91015 15 12.5 15H41.5C45.0899 15 48 17.9101 48 21.5V23H6V21.5Z"
          fill="#262930"
        />
        <rect x="11" y="26.5" width="12" height="13" rx="3" fill="#F3F1EC" />
        <circle cx="17" cy="31" r="2.8" fill="#525763" />
        <path
          d="M13 38C13.6 35.8 15.1 34.8 17 34.8C18.9 34.8 20.4 35.8 21 38"
          fill="#525763"
        />
        <rect x="27" y="27" width="8.5" height="5.5" rx="1.5" fill="#DFC79B" />
        <rect x="27" y="35" width="16" height="2.4" rx="1.2" fill="#FFFFFF" />
        <rect x="27" y="39" width="11" height="2.2" rx="1.1" fill="#CBC8C0" />
        <circle cx="44" cy="41" r="7" fill="#A68B61" />
        <path
          d="M41 41L43.1 43.1L47.2 39"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // 2. Layanan Pencatatan Sipil — Official Civil Deeds / Certificate Scroll with Champagne Seal
  if (
    hay.includes("pencatatan") ||
    hay.includes("sipil") ||
    hay.includes("peristiwa") ||
    index % 4 === 1
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 56 56"
        fill="none"
        aria-hidden="true"
        className="kpi-illus-svg"
      >
        <rect x="15" y="7" width="31" height="39" rx="5" fill="#EAE6DD" />
        <rect
          x="9"
          y="11"
          width="32"
          height="40"
          rx="5"
          fill="#FFFFFF"
          stroke="#D4CEC2"
          strokeWidth="1.8"
        />
        <path
          d="M9 16C9 13.2386 11.2386 11 14 11H36C38.7614 11 41 13.2386 41 16V18.5H9V16Z"
          fill="#3D414B"
        />
        <rect x="14" y="23" width="22" height="2.6" rx="1.3" fill="#2B2E35" />
        <rect x="14" y="28" width="18" height="2.4" rx="1.2" fill="#8B909B" />
        <rect x="14" y="33" width="14" height="2.4" rx="1.2" fill="#8B909B" />
        <rect x="14" y="38" width="11" height="2.4" rx="1.2" fill="#CBC8C0" />
        <path d="M37 40L34.5 51L39 48.4L43.5 51L41 40H37Z" fill="#6E5A3D" />
        <circle cx="39" cy="37.5" r="7" fill="#A68B61" />
        <circle cx="39" cy="37.5" r="4.2" fill="#EDE0C4" />
      </svg>
    );
  }

  // 3. Wilayah Administrasi (6 Kecamatan & 67 Kelurahan) — Soft Slate Folding Map & Pin
  if (
    hay.includes("wilayah") ||
    hay.includes("administrasi") ||
    hay.includes("kecamatan") ||
    index % 4 === 2
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 56 56"
        fill="none"
        aria-hidden="true"
        className="kpi-illus-svg"
      >
        <path d="M7 17L19 12V43L7 48V17Z" fill="#686E7C" />
        <path d="M19 12L34 17V48L19 43V12Z" fill="#4A4F5B" />
        <path d="M34 17L48 12V43L34 48V17Z" fill="#C6AD84" />
        <path
          d="M11 31L22 25L33 32L44 24"
          stroke="#F4EFE6"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M35 8C29.8 8 25.6 12.2 25.6 17.4C25.6 24.4 35 34.2 35 34.2C35 34.2 44.4 24.4 44.4 17.4C44.4 12.2 40.2 8 35 8Z"
          fill="#262930"
        />
        <circle cx="35" cy="17.2" r="3.8" fill="#DFC79B" />
      </svg>
    );
  }

  // 4. Sistem Informasi Terpusat (SIAK) — Graphite Server Tiers + Champagne Security Shield
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className="kpi-illus-svg"
    >
      <rect x="9" y="10" width="32" height="10" rx="3.5" fill="#2B2E35" />
      <circle cx="15" cy="15" r="1.8" fill="#CBC8C0" />
      <circle cx="20" cy="15" r="1.8" fill="#DFC79B" />
      <rect x="26" y="13.8" width="10" height="2.4" rx="1.2" fill="#EAE6DD" />

      <rect x="9" y="23" width="32" height="10" rx="3.5" fill="#3D414B" />
      <circle cx="15" cy="28" r="1.8" fill="#EAE6DD" />
      <circle cx="20" cy="28" r="1.8" fill="#DFC79B" />
      <rect x="26" y="26.8" width="10" height="2.4" rx="1.2" fill="#F4F2EE" />

      <rect x="9" y="36" width="32" height="10" rx="3.5" fill="#1E2025" />
      <circle cx="15" cy="41" r="1.8" fill="#CBC8C0" />
      <circle cx="20" cy="41" r="1.8" fill="#DFC79B" />
      <rect x="26" y="39.8" width="10" height="2.4" rx="1.2" fill="#EAE6DD" />

      <path
        d="M41 25L49 28.2V35.2C49 40.5 45.6 45.1 41 46.8C36.4 45.1 33 40.5 33 35.2V28.2L41 25Z"
        fill="#A68B61"
      />
      <path
        d="M38.2 35.8L40.2 37.8L44.2 33.6"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Footer({
  name,
  contact = [],
}: {
  name: string;
  contact?: ContactSocialItem[];
}) {
  const fullName =
    name && /dinas kependudukan/i.test(name)
      ? name
      : "Disdukcapil Kota Serang";

  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        {/* Column 1: Identitas Instansi & Ikuti Kami */}
        <div>
          <div className="footer-brand">
            <span className="footer-brand-mark" aria-hidden="true">
              <Image
                unoptimized
                src="/images/logo-kota-serang.png"
                alt="Lambang Kota Serang"
                width={38}
                height={38}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </span>
            <div>
              <small className="footer-brand-eyebrow">PEMERINTAH KOTA SERANG</small>
              <strong>Dinas Kependudukan dan Pencatatan Sipil</strong>
            </div>
          </div>
          <p className="footer-desc">
            Portal informasi pelayanan administrasi kependudukan dan pencatatan
            sipil Pemerintah Kota Serang, Provinsi Banten.
          </p>
          <div className="footer-meta">
            <span>
              <MapPin size={13} />
              Jl. Jend. Sudirman No.5, Sumurpecung, Kec. Serang, Banten 42118
            </span>
            <span>
              <Clock size={13} />
              Jam Operasional: Senin – Jumat (08:00 – 16:00 WIB)
            </span>
          </div>

          <div className="footer-social-block">
            <span className="footer-social-heading">Ikuti kami</span>
            <SocialMediaIconsRow contact={contact} size={26} />
          </div>
        </div>

        {/* Column 2: Navigasi */}
        <div>
          <h3>Navigasi</h3>
          <div className="footer-links">
            <Link href="/">Beranda</Link>
            <Link href="/profil">Profil Dinas</Link>
            <Link href="/pimpinan">Pimpinan Daerah</Link>
            <Link href="/organisasi">Struktur Organisasi</Link>
            <Link href="/kontak">Kontak &amp; Pengaduan</Link>
          </div>
        </div>

        {/* Column 3: Pelayanan */}
        <div>
          <h3>Pelayanan</h3>
          <div className="footer-links">
            <Link href="/layanan/ktp-elektronik">KTP Elektronik (KTP-el)</Link>
            <Link href="/layanan/kartu-keluarga">Kartu Keluarga (KK)</Link>
            <Link href="/layanan/akta-kelahiran">KIA &amp; Akta Pencatatan Sipil</Link>
            <Link href="/layanan/pindah-datang-penduduk">Pindah dan Datang</Link>
            <Link href="/layanan/identitas-kependudukan-digital">
              KTP Digital (IKD)
            </Link>
          </div>
        </div>

        {/* Column 4: Informasi Publik */}
        <div>
          <h3>Informasi Publik</h3>
          <div className="footer-links">
            <Link href="/berita">Berita Terkini</Link>
            <Link href="/pengumuman">Pengumuman Resmi</Link>
            <Link href="/galeri">Agenda &amp; Galeri</Link>
            <Link href="/unduhan">Dokumen &amp; Formulir</Link>
            <Link href="/faq">FAQ &amp; Survei Kepuasan</Link>
          </div>
        </div>

        {/* Column 5: Lokasi Kantor (Maps) */}
        <div className="footer-map-col">
          <h3>Lokasi Kantor</h3>
          <div className="footer-map-frame">
            <iframe
              title="Peta Lokasi Kantor Disdukcapil Kota Serang"
              src="https://maps.google.com/maps?q=Dinas+Kependudukan+dan+Pencatatan+Sipil+Kota+Serang&hl=id&z=15&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
          <a
            className="footer-map-link"
            href="https://www.google.com/maps/search/?api=1&query=Dinas+Kependudukan+dan+Pencatatan+Sipil+Kota+Serang"
            target="_blank"
            rel="noreferrer"
          >
            <MapPin size={12} aria-hidden="true" />
            <span>Buka di Google Maps</span>
            <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="footer-bottom-bar">
        <div className="wrap footer-bottom">
          <div>
            &copy; {new Date().getFullYear()} {fullName} &bull; Pemerintah Kota Serang.
          </div>
          <div className="footer-bottom-links">
            <Link href="/kontak">Kontak</Link>
            <span aria-hidden="true">&bull;</span>
            <Link href="/pencarian">Pencarian</Link>
            <span aria-hidden="true">&bull;</span>
            <Link href="/login">Portal Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
