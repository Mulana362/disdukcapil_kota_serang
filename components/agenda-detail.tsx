import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock,
  FileText,
  Landmark,
  MapPin,
  Tag,
  UsersRound,
} from "lucide-react";
import { dateLabel, safeLink } from "@/lib/cms";
import type { FallbackContentEntry } from "@/lib/data";
import { InformasiTabs } from "./subnav-tabs";
import styles from "./agenda-detail.module.css";

export function AgendaDetail({ entry }: { entry: FallbackContentEntry }) {
  const date = entry.eventDate;
  const details: { label: string; icon: typeof CalendarDays; value: ReactNode }[] = [
    {
      label: "Tanggal",
      icon: CalendarDays,
      value: date && <time dateTime={date.toISOString()}>{dateLabel(date)}</time>,
    },
    { label: "Waktu", icon: Clock, value: entry.value?.trim() },
    { label: "Lokasi", icon: MapPin, value: entry.subtitle?.trim() },
    { label: "Kategori", icon: Tag, value: entry.agendaCategory?.trim() },
    { label: "Penyelenggara", icon: Landmark, value: entry.agendaOrganizer?.trim() },
    { label: "Sasaran Peserta", icon: UsersRound, value: entry.agendaAudience?.trim() },
  ].filter(({ value }) => Boolean(value));
  const description = entry.body?.trim();
  const relatedHref = safeLink(entry.link);

  return (
    <section className={`wrap ${styles.section}`}>
      <InformasiTabs />
      <Link href="/agenda" className={`btn outline ${styles.back}`}>
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke Daftar Agenda
      </Link>

      <div className={styles.layout}>
        {details.length > 0 && (
          <section className={`card ${styles.facts}`} aria-labelledby="agenda-facts">
            <h2 id="agenda-facts">Informasi Kegiatan</h2>
            <dl>
              {details.map(({ label, icon: Icon, value }) => (
                <div className={styles.fact} key={label}>
                  <dt>
                    <span className={styles.icon}><Icon size={19} aria-hidden="true" /></span>
                    {label}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section className={`card ${styles.description}`} aria-labelledby="agenda-description">
          <h2 id="agenda-description">
            <span className={styles.icon}><FileText size={19} aria-hidden="true" /></span>
            Deskripsi Kegiatan
          </h2>
          <p>{description || "Deskripsi kegiatan belum dipublikasikan."}</p>
          {relatedHref && (
            relatedHref.startsWith("/") ? (
              <Link className="text-link" href={relatedHref}>
                Buka Tautan Terkait <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            ) : (
              <a className="text-link" href={relatedHref} target="_blank" rel="noopener noreferrer">
                Buka Tautan Terkait <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )
          )}
        </section>
      </div>
    </section>
  );
}
