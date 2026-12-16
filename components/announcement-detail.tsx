import Image from "next/image";
import Link from "next/link";
import { Megaphone, CalendarDays, ArrowLeft, ArrowRight, ArrowUpRight, ShieldCheck, Building2, Tag, FileText, Download } from "lucide-react";
import { dateLabel, safeLink } from "@/lib/cms";
import type { FallbackContentEntry } from "@/lib/data";
import { DocumentDownloadLink } from "./document-download-link";
import { InformasiTabs } from "./subnav-tabs";
import styles from "./announcement-detail.module.css";

function splitParagraphs(text?: string | null): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);
}

export function AnnouncementDetail({ entry }: { entry: FallbackContentEntry }) {
  const publishedDate = entry.eventDate ?? entry.createdAt;
  const publishedIso =
    publishedDate instanceof Date
      ? publishedDate.toISOString()
      : new Date(publishedDate).toISOString();
  const category = entry.subtitle?.trim() || "Pengumuman Dinas";
  const statusNote = entry.value?.trim() || null;
  const paragraphs = splitParagraphs(entry.body);
  const relatedHref = safeLink(entry.link);
  const isPdfLink = Boolean(relatedHref && /\.pdf(\?.*)?$/i.test(relatedHref));

  return (
    <section className={`wrap ${styles.section}`}>
      <InformasiTabs />

      <div className={styles.layout}>
        <article className={`card ${styles.document}`} aria-labelledby="announcement-title">
          {/* Kop / Identitas Resmi Pengumuman */}
          <header className={styles.docHeader}>
            <div className={styles.agencyRow}>
              <span className={styles.agencyCrest} aria-hidden="true">
                <Image
                  unoptimized
                  src="/images/logo-kota-serang.png"
                  alt=""
                  width={36}
                  height={36}
                />
              </span>
              <div className={styles.agencyText}>
                <small>PEMERINTAH KOTA SERANG</small>
                <strong>Dinas Kependudukan dan Pencatatan Sipil</strong>
              </div>
              <span className={styles.officialBadge}>
                <ShieldCheck size={14} aria-hidden="true" /> Pengumuman Resmi
              </span>
            </div>

            <div className={styles.titleBlock}>
              <div className={styles.metaChips}>
                <span className={styles.categoryChip}>
                  <Megaphone size={13} aria-hidden="true" />
                  {category}
                </span>
                {publishedDate && (
                  <span className={styles.dateChip}>
                    <CalendarDays size={13} aria-hidden="true" />
                    <time dateTime={publishedIso}>{dateLabel(publishedDate)}</time>
                  </span>
                )}
                {statusNote && (
                  <span className={styles.statusChip}>{statusNote}</span>
                )}
              </div>

              <h2 id="announcement-title" className={styles.title}>
                {entry.title}
              </h2>
            </div>
          </header>

          {/* Isi Lengkap Pengumuman dari CMS */}
          <div className={styles.contentBody}>
            {paragraphs.length > 0 ? (
              paragraphs.map((paragraph, idx) => (
                <p key={idx} className={styles.paragraph}>
                  {paragraph}
                </p>
              ))
            ) : (
              <p className={styles.emptyBody}>
                Rincian isi pengumuman belum tersedia pada sistem manajemen konten.
              </p>
            )}
          </div>

          <footer className={styles.docFooter}>
            <Link href="/pengumuman" className="btn outline">
              <ArrowLeft size={16} aria-hidden="true" />
              Kembali ke Daftar Pengumuman
            </Link>

            {relatedHref && (
              isPdfLink ? (
                <DocumentDownloadLink
                  className="btn primary"
                  href={relatedHref}
                  filename={entry.slug}
                >
                  <Download size={15} aria-hidden="true" /> Unduh Lampiran PDF
                </DocumentDownloadLink>
              ) : relatedHref.startsWith("/") ? (
                <Link className="btn primary" href={relatedHref} prefetch={true}>
                  Lihat Halaman Terkait <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <a
                  className="btn primary"
                  href={relatedHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Buka Tautan Resmi <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )
            )}
          </footer>
        </article>

        {/* Panel Ringkasan Metadata Resmi */}
        <aside className={`card ${styles.metaCard}`} aria-labelledby="announcement-meta-heading">
          <h3 id="announcement-meta-heading" className={styles.metaHeading}>
            <FileText size={17} aria-hidden="true" />
            Informasi Publikasi
          </h3>

          <dl className={styles.metaList}>
            <div className={styles.metaItem}>
              <dt>
                <Tag size={15} aria-hidden="true" />
                Kategori
              </dt>
              <dd>{category}</dd>
            </div>

            {publishedDate && (
              <div className={styles.metaItem}>
                <dt>
                  <CalendarDays size={15} aria-hidden="true" />
                  Tanggal Terbit
                </dt>
                <dd>
                  <time dateTime={publishedIso}>{dateLabel(publishedDate)}</time>
                </dd>
              </div>
            )}

            {statusNote && (
              <div className={styles.metaItem}>
                <dt>
                  <Megaphone size={15} aria-hidden="true" />
                  Keterangan
                </dt>
                <dd>{statusNote}</dd>
              </div>
            )}

            <div className={styles.metaItem}>
              <dt>
                <Building2 size={15} aria-hidden="true" />
                Unit Penerbit
              </dt>
              <dd>Disdukcapil Kota Serang</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
