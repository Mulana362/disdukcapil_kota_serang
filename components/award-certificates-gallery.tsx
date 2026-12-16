"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Award,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  X,
} from "lucide-react";
import type { AwardCertificateItem } from "@/lib/certificates";
import styles from "./award-certificates-gallery.module.css";

export function AwardCertificatesGallery({
  items,
  emptyText = "Dokumen sertifikat penghargaan resmi belum diunggah pada sistem manajemen konten.",
}: {
  items: AwardCertificateItem[];
  emptyText?: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeItem =
    activeIndex !== null && items[activeIndex] ? items[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveIndex(null);
      } else if (event.key === "ArrowRight" && items.length > 1) {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % items.length,
        );
      } else if (event.key === "ArrowLeft" && items.length > 1) {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length,
        );
      }
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, items.length]);

  if (!items.length) {
    return (
      <div className={`card ${styles.emptyCard}`}>
        <span className={styles.emptyIcon} aria-hidden="true">
          <Award size={24} />
        </span>
        <div>
          <strong>Arsip Sertifikat Penghargaan Resmi</strong>
          <p>{emptyText}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={styles.grid}>
        {items.map((cert, index) => (
          <article className={`card ${styles.card}`} key={cert.id}>
            <button
              type="button"
              className={styles.previewBtn}
              onClick={() => setActiveIndex(index)}
              aria-label={`Lihat ukuran penuh sertifikat ${cert.title}`}
            >
              <div className={styles.frame}>
                <Image
                  unoptimized
                  src={cert.image}
                  alt={cert.title}
                  fill
                  sizes="(max-width: 700px) 92vw, (max-width: 1080px) 46vw, 360px"
                  className={styles.certImg}
                />
              </div>
              <span className={styles.zoomBadge} aria-hidden="true">
                <Maximize2 size={13} /> Ukuran Penuh
              </span>
            </button>

            <div className={styles.body}>
              <div className={styles.topMeta}>
                <span className={styles.yearChip}>
                  <CalendarDays size={13} aria-hidden="true" />
                  Tahun {cert.year}
                </span>
              </div>

              <h3 className={styles.title}>{cert.title}</h3>

              <p className={styles.issuer}>
                <Building2 size={14} aria-hidden="true" />
                <span>{cert.issuer}</span>
              </p>

              {cert.description && (
                <p className={styles.description}>{cert.description}</p>
              )}
            </div>
          </article>
        ))}
      </div>

      {activeItem && (
        <div
          className={styles.lightboxBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-lightbox-title"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className={styles.lightboxPanel}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.lightboxHeader}>
              <div>
                <span className={styles.lightboxEyebrow}>
                  DOKUMEN SERTIFIKAT PENGHARGAAN • TAHUN {activeItem.year}
                </span>
                <h3 id="cert-lightbox-title" className={styles.lightboxTitle}>
                  {activeItem.title}
                </h3>
                <p className={styles.lightboxIssuer}>
                  Diberikan oleh: <strong>{activeItem.issuer}</strong>
                </p>
              </div>

              <div className={styles.lightboxActions}>
                <a
                  href={activeItem.image}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn outline sm"
                >
                  <ExternalLink size={14} aria-hidden="true" /> Buka Berkas Asli
                </a>
                <button
                  type="button"
                  className="btn primary sm"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Tutup tampilan sertifikat"
                >
                  <X size={16} aria-hidden="true" /> Tutup
                </button>
              </div>
            </div>

            <div className={styles.lightboxStage}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeItem.image}
                alt={activeItem.title}
                className={styles.lightboxFullImg}
              />
            </div>

            {items.length > 1 && activeIndex !== null && (
              <div className={styles.lightboxFooter}>
                <button
                  type="button"
                  className="btn outline sm"
                  onClick={() =>
                    setActiveIndex(
                      (activeIndex - 1 + items.length) % items.length,
                    )
                  }
                >
                  <ChevronLeft size={16} aria-hidden="true" /> Sebelumnya
                </button>
                <span className={styles.lightboxCounter}>
                  {activeIndex + 1} dari {items.length} Sertifikat
                </span>
                <button
                  type="button"
                  className="btn outline sm"
                  onClick={() =>
                    setActiveIndex((activeIndex + 1) % items.length)
                  }
                >
                  Berikutnya <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
