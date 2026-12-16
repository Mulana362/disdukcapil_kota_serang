import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Building2, ClipboardList, FileText, Layers3, LayoutList } from "lucide-react";
import { safeLink } from "@/lib/cms";
import type { FallbackContentEntry } from "@/lib/data";
import styles from "./organization-detail.module.css";

function lines(value?: string | null) {
  return value?.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) ?? [];
}

function linkedLines(value?: string | null) {
  return lines(value).flatMap((line) => {
    const [name, url = ""] = line.split("|", 2).map((part) => part.trim());
    return name ? [{ name, href: safeLink(url) }] : [];
  });
}

export function OrganizationDetail({ entry }: { entry: FallbackContentEntry }) {
  const profile = entry.body?.trim();
  const services = linkedLines(entry.organizationServices);
  const documents = linkedLines(entry.organizationDocuments);
  const related = safeLink(entry.link);
  if (related && !documents.some((item) => item.href === related)) {
    documents.push({ name: "Buka Tautan Terkait", href: related });
  }

  const sections = [
    { title: "Tugas dan Fungsi", icon: ClipboardList, items: lines(entry.organizationDuties).map((name) => ({ name, href: undefined })) },
    { title: "Ruang Lingkup Pekerjaan", icon: Layers3, items: lines(entry.organizationScope).map((name) => ({ name, href: undefined })) },
    { title: "Jenis Pelayanan", icon: LayoutList, items: services },
    { title: "Dasar Hukum dan Dokumen Pendukung", icon: FileText, items: documents },
  ].filter(({ items }) => items.length > 0);

  return (
    <div className={styles.detail}>
      {(profile || entry.value?.trim()) && (
        <section className={`card ${styles.profile}`}>
          <h2><Building2 aria-hidden="true" /> Profil Bidang</h2>
          {entry.value?.trim() && <span className={styles.badge}>{entry.value}</span>}
          {profile && <p className={styles.description}>{profile}</p>}
        </section>
      )}

      {sections.length > 0 && (
        <div className={styles.grid}>
          {sections.map(({ title, icon: Icon, items }) => (
            <section key={title} className={`card ${styles.section}`}>
              <h2><Icon aria-hidden="true" /> {title}</h2>
              <ul>
                {items.map(({ name, href }, index) => (
                  <li key={`${index}-${name}`}>
                    {href ? (
                      href.startsWith("/") ? (
                        <Link className={styles.link} href={href}>
                          {name} <ArrowUpRight size={15} aria-hidden="true" />
                        </Link>
                      ) : (
                        <a className={styles.link} href={href} target="_blank" rel="noopener noreferrer">
                          {name} <ArrowUpRight size={15} aria-hidden="true" />
                        </a>
                      )
                    ) : name}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Link href="/organisasi" className={`btn outline ${styles.back}`}>
        <ArrowLeft size={16} aria-hidden="true" /> Kembali ke Struktur Organisasi
      </Link>
    </div>
  );
}
