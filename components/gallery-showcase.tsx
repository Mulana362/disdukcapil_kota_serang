"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  CalendarDays,
  Film,
  Camera,
  Maximize2,
  X,
  ArrowRight,
  FolderOpen,
} from "lucide-react";
import { dateLabel, safeLink, isVideoMedia } from "@/lib/cms";

export interface GalleryDocItem {
  id: number;
  title: string;
  slug: string;
  subtitle: string | null;
  body: string | null;
  image: string | null;
  link: string | null;
  value: string | null;
  eventDate: Date | string | null;
}

const SLIDE_INTERVAL_MS = 7000; // 7 detik (dalam rentang 6–8 detik)

export function GalleryShowcase({
  items,
  compact = false,
}: {
  items: GalleryDocItem[];
  compact?: boolean;
}) {
  // Slideshow mengutamakan foto dokumentasi (atau sampul poster video bila tersedia)
  const slideItems = useMemo(() => {
    const withPhoto = items.filter((item) => Boolean(safeLink(item.image)));
    return withPhoto.length > 0 ? withPhoto : items;
  }, [items]);

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [mediaFilter, setMediaFilter] = useState<"all" | "photo" | "video">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const slideCount = slideItems.length;
  const safeSlideIndex = slideCount > 0 ? activeSlide % slideCount : 0;

  const goNext = useCallback(() => {
    if (slideCount <= 1) return;
    setActiveSlide((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const goPrev = useCallback(() => {
    if (slideCount <= 1) return;
    setActiveSlide((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  // Timer otomatis 7 detik (berhenti saat dijeda, hanya 1 slide, atau saat modal terbuka)
  useEffect(() => {
    if (!isPlaying || slideCount <= 1 || lightboxIndex !== null) return;
    const timer = window.setInterval(goNext, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, slideCount, lightboxIndex, goNext, safeSlideIndex]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      const cat = item.subtitle?.trim();
      if (cat) set.add(cat);
    });
    return ["Semua", ...Array.from(set)];
  }, [items]);

  const counts = useMemo(() => {
    let photos = 0;
    let videos = 0;
    items.forEach((it) => {
      if (isVideoMedia(it.link)) videos++;
      else photos++;
    });
    return { all: items.length, photo: photos, video: videos };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const itemIsVideo = isVideoMedia(item.link);
      if (mediaFilter === "photo" && itemIsVideo) return false;
      if (mediaFilter === "video" && !itemIsVideo) return false;
      if (
        categoryFilter !== "Semua" &&
        (item.subtitle?.trim() || "") !== categoryFilter
      ) {
        return false;
      }
      return true;
    });
  }, [items, mediaFilter, categoryFilter]);

  const gridItems = compact ? items.slice(0, 3) : filteredItems;

  // Navigasi keyboard & kunci scroll untuk Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((i) =>
          i === null ? null : (i + 1) % gridItems.length,
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((i) =>
          i === null
            ? null
            : (i - 1 + gridItems.length) % gridItems.length,
        );
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.removeProperty("overflow");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, gridItems.length]);

  if (!items.length) return null;

  const currentSlide = slideItems[safeSlideIndex];
  const activeLightboxItem =
    lightboxIndex !== null && gridItems[lightboxIndex]
      ? gridItems[lightboxIndex]
      : null;

  return (
    <div className="gallery-module-wrap">
      {/* 1. CINEMATIC FADE + SLOW ZOOM SLIDESHOW STAGE */}
      {slideCount > 0 && currentSlide && (
        <div
          className="gallery-slideshow-stage"
          role="region"
          aria-roledescription="carousel"
          aria-label="Slideshow Dokumentasi Kegiatan Disdukcapil Kota Serang"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") goPrev();
            if (e.key === "ArrowRight") goNext();
          }}
        >
          <div className="gallery-slides-viewport">
            {slideItems.map((slide, idx) => {
              const active = idx === safeSlideIndex;
              const imgUrl = safeLink(slide.image);
              const vidUrl = isVideoMedia(slide.link) ? safeLink(slide.link) : undefined;

              return (
                <div
                  key={slide.id}
                  className={`gallery-slide-layer ${active ? "is-active" : ""} ${
                    active && isPlaying ? "is-zooming" : ""
                  }`}
                  aria-hidden={!active}
                >
                  {imgUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgUrl}
                      alt={slide.title}
                      loading={idx === 0 ? "eager" : "lazy"}
                      decoding="async"
                      className="gallery-slide-img"
                    />
                  ) : vidUrl ? (
                    <video
                      src={vidUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="gallery-slide-img"
                    />
                  ) : (
                    <div className="gallery-slide-fallback">
                      <FolderOpen size={42} strokeWidth={1.5} />
                    </div>
                  )}
                </div>
              );
            })}

            <div className="gallery-slide-scrim" aria-hidden="true" />

            {/* Top Status & Counter Bar */}
            <div className="gallery-stage-topbar">
              <span className="gallery-stage-badge">
                {isVideoMedia(currentSlide.link) ? (
                  <>
                    <Film size={13} aria-hidden="true" /> VIDEO &amp; FOTO DOKUMENTASI
                  </>
                ) : (
                  <>
                    <Camera size={13} aria-hidden="true" /> ARSIP VISUAL RESMI
                  </>
                )}
              </span>

              <span className="gallery-stage-counter" aria-live="polite">
                {String(safeSlideIndex + 1).padStart(2, "0")} /{" "}
                {String(slideCount).padStart(2, "0")}
              </span>
            </div>

            {/* Bottom Caption & Transport Controls (Prev / Play-Pause / Next) */}
            <div className="gallery-stage-OverlayBottom">
              <div className="gallery-stage-caption">
                <div className="gallery-stage-meta">
                  <span>{currentSlide.subtitle || "Dokumentasi Pelayanan"}</span>
                  {currentSlide.eventDate && (
                    <>
                      <span aria-hidden="true">&bull;</span>
                      <span>
                        <CalendarDays size={13} aria-hidden="true" />{" "}
                        {dateLabel(currentSlide.eventDate)}
                      </span>
                    </>
                  )}
                </div>

                <h3>
                  <Link href={`/galeri/${currentSlide.slug}`} prefetch={true}>
                    {currentSlide.title}
                  </Link>
                </h3>

                {currentSlide.body && (
                  <p className="gallery-stage-desc">{currentSlide.body}</p>
                )}
              </div>

              <div className="gallery-stage-controls-wrap">
                <div
                  className="gallery-transport-bar"
                  role="group"
                  aria-label="Kontrol Slideshow"
                >
                  <button
                    type="button"
                    className="gallery-ctrl-btn"
                    onClick={goPrev}
                    disabled={slideCount <= 1}
                    aria-label="Slide sebelumnya"
                    title="Sebelumnya (Previous)"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                    <span className="gallery-ctrl-label">Prev</span>
                  </button>

                  <button
                    type="button"
                    className={`gallery-ctrl-btn gallery-ctrl-playpause ${
                      isPlaying ? "playing" : "paused"
                    }`}
                    onClick={() => setIsPlaying((p) => !p)}
                    disabled={slideCount <= 1}
                    aria-label={
                      isPlaying
                        ? "Jeda pergantian otomatis (Pause)"
                        : "Putar pergantian otomatis (Play)"
                    }
                    title={isPlaying ? "Pause Slideshow" : "Play Slideshow"}
                  >
                    {isPlaying ? (
                      <>
                        <Pause size={16} aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play size={16} aria-hidden="true" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="gallery-ctrl-btn"
                    onClick={goNext}
                    disabled={slideCount <= 1}
                    aria-label="Slide berikutnya"
                    title="Berikutnya (Next)"
                  >
                    <span className="gallery-ctrl-label">Next</span>
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>

                {slideCount > 1 && (
                  <div className="gallery-dots" role="tablist" aria-label="Pilih slide">
                    {slideItems.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === safeSlideIndex}
                        aria-label={`Tampilkan dokumentasi ${idx + 1}: ${s.title}`}
                        className={`gallery-dot ${idx === safeSlideIndex ? "active" : ""}`}
                        onClick={() => setActiveSlide(idx)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Animated 7-Second Progress Indicator */}
            {slideCount > 1 && (
              <div className="gallery-progress-track" aria-hidden="true">
                <div
                  key={`${safeSlideIndex}-${isPlaying ? "play" : "pause"}`}
                  className={`gallery-progress-bar ${
                    isPlaying && lightboxIndex === null ? "running" : "paused"
                  }`}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. FILTER BAR (Halaman /galeri penuh) */}
      {!compact && (
        <div className="gallery-filter-toolbar">
          <div className="tab-bar" role="tablist" aria-label="Filter jenis media">
            <button
              type="button"
              role="tab"
              aria-selected={mediaFilter === "all"}
              className={`tab-button ${mediaFilter === "all" ? "active" : ""}`}
              onClick={() => setMediaFilter("all")}
            >
              <span>Semua Media</span>
              <span className="tab-badge">{counts.all}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mediaFilter === "photo"}
              className={`tab-button ${mediaFilter === "photo" ? "active" : ""}`}
              onClick={() => setMediaFilter("photo")}
            >
              <Camera size={14} aria-hidden="true" />
              <span>Foto</span>
              <span className="tab-badge">{counts.photo}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mediaFilter === "video"}
              className={`tab-button ${mediaFilter === "video" ? "active" : ""}`}
              onClick={() => setMediaFilter("video")}
            >
              <Film size={14} aria-hidden="true" />
              <span>Video</span>
              <span className="tab-badge">{counts.video}</span>
            </button>
          </div>

          {categories.length > 2 && (
            <div className="gallery-cat-pills" aria-label="Filter kategori dokumentasi">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`gallery-cat-pill ${categoryFilter === cat ? "active" : ""}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. MODERN RESPONSIVE DOCUMENTATION GRID */}
      {gridItems.length > 0 ? (
        <div className="gallery-bento-grid">
          {gridItems.map((item, idx) => {
            const imgSrc = safeLink(item.image);
            const videoSrc = isVideoMedia(item.link) ? safeLink(item.link) : undefined;

            return (
              <article className="gallery-doc-card" key={item.id}>
                <div
                  className="gallery-doc-media"
                  onClick={() => setLightboxIndex(idx)}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    videoSrc
                      ? `Putar video dokumentasi: ${item.title}`
                      : `Perbesar foto dokumentasi: ${item.title}`
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setLightboxIndex(idx);
                    }
                  }}
                >
                  {videoSrc ? (
                    <video
                      src={videoSrc}
                      poster={imgSrc}
                      muted
                      playsInline
                      preload="metadata"
                      className="gallery-doc-thumb"
                    />
                  ) : imgSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgSrc}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="gallery-doc-thumb"
                    />
                  ) : (
                    <div className="gallery-doc-empty">
                      <FolderOpen size={28} strokeWidth={1.6} />
                      <span>Dokumentasi Kegiatan</span>
                    </div>
                  )}

                  <span className="gallery-doc-cat-badge">
                    {item.subtitle || "Dokumentasi"}
                  </span>

                  <span className="gallery-doc-action-pill" aria-hidden="true">
                    {videoSrc ? (
                      <>
                        <Play size={14} /> Putar Video
                      </>
                    ) : (
                      <>
                        <Maximize2 size={14} /> Perbesar
                      </>
                    )}
                  </span>
                </div>

                <div className="gallery-doc-body">
                  <div className="gallery-doc-meta">
                    <span>
                      {videoSrc ? (
                        <>
                          <Film size={12} aria-hidden="true" /> Video
                        </>
                      ) : (
                        <>
                          <Camera size={12} aria-hidden="true" /> Foto
                        </>
                      )}
                    </span>
                    {item.eventDate && (
                      <>
                        <span aria-hidden="true">&bull;</span>
                        <span>
                          <CalendarDays size={12} aria-hidden="true" />{" "}
                          {dateLabel(item.eventDate)}
                        </span>
                      </>
                    )}
                  </div>

                  <h3>
                    <Link href={`/galeri/${item.slug}`} prefetch={true}>
                      {item.title}
                    </Link>
                  </h3>

                  {item.body && <p className="line-clamp">{item.body}</p>}

                  <div className="gallery-doc-footer">
                    <button
                      type="button"
                      className="text-link gallery-preview-trigger"
                      onClick={() => setLightboxIndex(idx)}
                    >
                      {videoSrc ? "Tonton Dokumentasi" : "Lihat Foto Penuh"}
                    </button>
                    <Link
                      className="text-link"
                      href={`/galeri/${item.slug}`}
                      prefetch={true}
                    >
                      Detail Kegiatan <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <FolderOpen size={26} className="accent-icon" />
          <p>Belum ada dokumentasi yang sesuai dengan filter kategori tersebut.</p>
        </div>
      )}

      {/* 4. LIGHTBOX / PEMUTAR VIDEO & PRATINJAU FOTO PENUH */}
      {activeLightboxItem && (
        <div
          className="gallery-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="gallery-lightbox-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gallery-lightbox-head">
              <div>
                <span className="gallery-lightbox-cat">
                  {activeLightboxItem.subtitle || "Dokumentasi Resmi"}
                  {activeLightboxItem.eventDate
                    ? ` • ${dateLabel(activeLightboxItem.eventDate)}`
                    : ""}
                </span>
                <h3>{activeLightboxItem.title}</h3>
              </div>

              <button
                type="button"
                className="gallery-lightbox-close"
                onClick={() => setLightboxIndex(null)}
                aria-label="Tutup tampilan penuh"
              >
                <X size={20} />
              </button>
            </div>

            <div className="gallery-lightbox-stage">
              {isVideoMedia(activeLightboxItem.link) &&
              safeLink(activeLightboxItem.link) ? (
                <video
                  key={activeLightboxItem.id}
                  src={safeLink(activeLightboxItem.link)}
                  poster={safeLink(activeLightboxItem.image)}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  className="gallery-lightbox-media"
                />
              ) : safeLink(activeLightboxItem.image) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={safeLink(activeLightboxItem.image)}
                  alt={activeLightboxItem.title}
                  className="gallery-lightbox-media"
                />
              ) : null}

              {gridItems.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gallery-lightbox-nav prev"
                    aria-label="Dokumentasi sebelumnya"
                    onClick={() =>
                      setLightboxIndex((i) =>
                        i === null
                          ? 0
                          : (i - 1 + gridItems.length) % gridItems.length,
                      )
                    }
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button
                    type="button"
                    className="gallery-lightbox-nav next"
                    aria-label="Dokumentasi berikutnya"
                    onClick={() =>
                      setLightboxIndex((i) =>
                        i === null ? 0 : (i + 1) % gridItems.length,
                      )
                    }
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>

            {activeLightboxItem.body && (
              <p className="gallery-lightbox-desc">{activeLightboxItem.body}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
