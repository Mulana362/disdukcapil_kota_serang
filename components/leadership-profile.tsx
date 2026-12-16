import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  GraduationCap,
  UserRound,
} from "lucide-react";
import { Picture } from "@/components/public-ui";
import { safeLink } from "@/lib/cms";
import type { FallbackContentEntry } from "@/lib/data";
import styles from "./leadership-profile.module.css";

function lines(value?: string | null) {
  return value?.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) ?? [];
}

function resolveOfficialSourceLink(raw?: string | null): string | undefined {
  const href = safeLink(raw);
  if (!href) return undefined;
  // Only treat external https:// URLs or official document files as valid profile source links
  if (href.startsWith("https://")) return href;
  if (href.startsWith("/media/") || href.startsWith("/formulir-resmi/")) return href;
  return undefined;
}

function resolvePeriodLabel(raw?: string | null): string | null {
  const cleaned = raw?.trim();
  if (!cleaned) return null;
  if (/^(dinas kependudukan|disdukcapil|pemerintah kota serang)/i.test(cleaned)) {
    return null;
  }
  return cleaned.replace(/^periode\s+/i, "").trim() || null;
}

function resolveBiography(entry: FallbackContentEntry, isHeadOfAgency: boolean): {
  text: string;
  isPlaceholder: boolean;
} {
  const raw = entry.body?.trim() || "";
  const isGenericWelcome =
    !raw || /^selamat datang di portal informasi resmi/i.test(raw);

  if (!isGenericWelcome) {
    return { text: raw, isPlaceholder: false };
  }

  if (isHeadOfAgency) {
    return {
      text: "Pejabat pimpinan tinggi pratama yang memimpin penyelenggaraan urusan pemerintahan daerah di bidang administrasi kependudukan dan pencatatan sipil Kota Serang, meliputi pelayanan pendaftaran penduduk, pencatatan sipil, pengelolaan informasi administrasi kependudukan (SIAK), serta inovasi pelayanan publik.",
      isPlaceholder: true,
    };
  }

  return {
    text: "Deskripsi profil dan biografi resmi pejabat belum dipublikasikan pada basis data.",
    isPlaceholder: true,
  };
}

export function LeadershipProfile({ entry }: { entry: FallbackContentEntry }) {
  const isHeadOfAgency =
    entry.kind === "kepala_dinas" ||
    /kepala\s*(dinas|disdukcapil)/i.test(entry.subtitle || "");
  const period = resolvePeriodLabel(entry.value);
  const source = resolveOfficialSourceLink(entry.link);
  const hasPhoto = Boolean(safeLink(entry.image));
  const bio = resolveBiography(entry, isHeadOfAgency);
  const roleTitle =
    entry.subtitle?.trim() ||
    (isHeadOfAgency
      ? "Kepala Dinas Kependudukan dan Pencatatan Sipil Kota Serang"
      : "Pimpinan Daerah Pemerintah Kota Serang");

  const histories = [
    {
      title: "Riwayat Pendidikan",
      icon: GraduationCap,
      items: lines(entry.educationHistory),
      emptyText: "Data riwayat pendidikan formal belum tersedia.",
    },
    {
      title: "Riwayat Jabatan dan Pengalaman",
      icon: BriefcaseBusiness,
      items: lines(entry.careerHistory),
      emptyText: "Data riwayat jabatan struktural belum tersedia.",
    },
  ];

  return (
    <article className={`card ${styles.profile}`} aria-labelledby="leadership-name">
      <div className={styles.portraitCol}>
        <div className={styles.portrait}>
          {hasPhoto ? (
            <Picture src={entry.image} label={entry.title} portrait />
          ) : (
            <div
              className={styles.portraitPlaceholder}
              role="img"
              aria-label={`Placeholder foto resmi ${entry.title}`}
            >
              <span className={styles.placeholderRing} aria-hidden="true">
                <UserRound size={42} strokeWidth={1.5} />
              </span>
              <strong className={styles.placeholderTitle}>Foto Resmi Pejabat</strong>
              <span className={styles.placeholderSub}>
                Potret resmi belum tersedia pada basis data
              </span>
            </div>
          )}
        </div>

        <div className={styles.unitCard}>
          <Building2 size={16} aria-hidden="true" />
          <div>
            <small>SATUAN KERJA</small>
            <strong>
              {isHeadOfAgency
                ? "Disdukcapil Kota Serang"
                : "Pemerintah Kota Serang"}
            </strong>
          </div>
        </div>
      </div>

      <div className={styles.information}>
        <header className={styles.identity}>
          <span className={styles.eyebrowTag}>
            {isHeadOfAgency
              ? "PROFIL KEPALA DINAS"
              : "PROFIL PIMPINAN DAERAH"}
          </span>
          <h2 id="leadership-name" className={styles.name}>{entry.title}</h2>
          <p className={styles.role}>{roleTitle}</p>
          {period ? (
            <span className={styles.period}>
              <CalendarDays size={15} aria-hidden="true" /> Periode {period}
            </span>
          ) : (
            <span className={styles.periodMuted}>
              <CalendarDays size={15} aria-hidden="true" /> Periode menjabat belum dicantumkan
            </span>
          )}
        </header>

        <section className={styles.section}>
          <h3>Profil &amp; Biografi Pejabat</h3>
          <p className={bio.isPlaceholder ? styles.biographyMuted : styles.biography}>
            {bio.text}
          </p>
        </section>

        <div className={styles.histories}>
          {histories.map(({ title, icon: Icon, items, emptyText }) => (
            <section className={styles.section} key={title}>
              <h3><Icon size={18} aria-hidden="true" /> {title}</h3>
              {items.length > 0 ? (
                <ul className={styles.list}>
                  {items.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
                </ul>
              ) : (
                <p className={styles.emptyNotice}>{emptyText}</p>
              )}
            </section>
          ))}
        </div>

        <footer className={styles.links}>
          <Link href="/pimpinan" className="btn outline sm">
            <ArrowLeft size={15} aria-hidden="true" /> Kembali ke Pimpinan Daerah &amp; Dinas
          </Link>
          {source && (
            source.startsWith("/") ? (
              <Link className="text-link" href={source}>
                Dokumen Profil Resmi <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            ) : (
              <a className="text-link" href={source} target="_blank" rel="noopener noreferrer">
                Sumber Profil Resmi <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )
          )}
        </footer>
      </div>
    </article>
  );
}
