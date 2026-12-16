"use client";

import { Children, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import styles from "./gallery-carousel.module.css";

const interval = 6000;
const motionPreference = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function prefersReducedMotion() {
  return window.matchMedia(motionPreference).matches;
}

export function GalleryCarousel({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const inView = useRef(false);
  const trackId = useId();
  const [{ columns, width }, setLayout] = useState({ columns: 1, width: 0 });
  const [position, setPosition] = useState(0);
  const [playOverride, setPlayOverride] = useState<boolean>();
  const reduceMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, () => false);
  const playing = playOverride ?? !reduceMotion;
  const pageCount = Math.max(1, Math.ceil(items.length / columns));
  const page = Math.min(Math.floor(position / columns), pageCount - 1);
  const start = Math.min(page * columns, Math.max(0, items.length - columns));

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const resize = new ResizeObserver(([entry]) => {
      setLayout({
        columns: Number(getComputedStyle(viewport).getPropertyValue("--gallery-columns")) || 1,
        width: entry.contentRect.width,
      });
    });
    resize.observe(viewport);
    const visibility = new IntersectionObserver(([entry]) => {
      inView.current = entry.isIntersecting;
    });
    visibility.observe(viewport);
    return () => {
      resize.disconnect();
      visibility.disconnect();
    };
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    const slides = trackRef.current?.children;
    if (!viewport || !slides?.length) return;
    const first = slides[0] as HTMLElement;
    const current = slides[start] as HTMLElement;
    viewport.scrollTo({ left: current.offsetLeft - first.offsetLeft, behavior: reduceMotion ? "instant" : "smooth" });
    viewport.querySelectorAll<HTMLVideoElement>("div[inert] video").forEach((video) => {
      if (!video.paused) video.pause();
    });
  }, [columns, items.length, reduceMotion, start, width]);

  useEffect(() => {
    if (!playing || pageCount <= 1) return;
    const timer = window.setInterval(() => {
      const viewport = viewportRef.current;
      if (!viewport || !inView.current || document.hidden || viewport.matches(":hover, :focus-within")) return;
      if (Array.from(viewport.querySelectorAll("video")).some((video) => !video.paused && !video.ended)) return;
      setPosition(((page + 1) % pageCount) * columns);
    }, interval);
    return () => window.clearInterval(timer);
  }, [columns, page, pageCount, playing]);

  function selectPage(target: number) {
    setPosition(((target + pageCount) % pageCount) * columns);
  }

  return (
    <div role="region" aria-roledescription="slideshow" aria-label="Dokumentasi galeri">
      <div className={styles.viewport} ref={viewportRef} id={trackId}>
        <div className={styles.track} ref={trackRef}>
          {Children.map(items, (item, index) => (
            <div inert={width > 0 && (index < start || index >= start + columns)}>
              {item}
            </div>
          ))}
        </div>
      </div>
      {width > 0 && pageCount > 1 && (
        <div className={styles.navigation}>
          <div className={styles.controls}>
            <button type="button" className="btn outline sm" aria-controls={trackId} aria-label="Dokumentasi sebelumnya" onClick={() => selectPage(page - 1)}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" className="btn outline sm" aria-controls={trackId} aria-label={playing ? "Jeda slideshow" : "Putar slideshow"} onClick={() => setPlayOverride(!playing)}>
              {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            </button>
            <button type="button" className="btn outline sm" aria-controls={trackId} aria-label="Dokumentasi berikutnya" onClick={() => selectPage(page + 1)}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className={styles.dots} role="group" aria-label="Posisi slideshow">
            {Array.from({ length: pageCount }, (_, index) => (
              <button
                type="button"
                key={index}
                className={styles.dot}
                aria-label={`Tampilkan slide ${index + 1} dari ${pageCount}`}
                aria-current={index === page ? "true" : undefined}
                aria-controls={trackId}
                onClick={() => selectPage(index)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
