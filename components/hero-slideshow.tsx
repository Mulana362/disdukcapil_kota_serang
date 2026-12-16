"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { ScheduledBanner } from "@/lib/banner-schedule";
import styles from "./hero-slideshow.module.css";

const slideInterval = 6500;
const day = 24 * 60 * 60 * 1000;

export function HeroSlideshow({
  banners,
  initialTime,
  nextStartsAt,
  children,
}: {
  banners: ScheduledBanner[];
  initialTime: number;
  nextStartsAt: number | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const [clock, setClock] = useState({ initialTime, now: initialTime });
  const [selected, setSelected] = useState<number>();
  const [paused, setPaused] = useState(false);
  const slideRef = useRef<HTMLDivElement>(null);
  const now = clock.initialTime === initialTime ? clock.now : initialTime;
  const available = useMemo(() => banners.filter(({ endsAt }) => now < endsAt), [banners, now]);
  const selectedIndex = Math.max(0, available.findIndex(({ id }) => id === selected));
  const current = available[selectedIndex];
  const canRotate = available.length > 1;

  useEffect(() => {
    if (!banners.length && nextStartsAt === null) return;

    const loadedAt = performance.now();
    let requestedUpcoming = false;
    let timer: ReturnType<typeof setTimeout>;
    function updateTime() {
      clearTimeout(timer);
      const time = initialTime + performance.now() - loadedAt;
      setClock({ initialTime, now: time });

      if (nextStartsAt !== null && nextStartsAt <= time && !requestedUpcoming) {
        requestedUpcoming = true;
        router.refresh();
      }
      const nextEnd = banners.reduce(
        (next, { endsAt }) => endsAt > time ? Math.min(next, endsAt) : next,
        Infinity,
      );
      const boundary = nextStartsAt !== null && !requestedUpcoming
        ? Math.min(nextEnd, nextStartsAt)
        : nextEnd;
      if (Number.isFinite(boundary)) {
        timer = setTimeout(updateTime, Math.min(day, Math.ceil(boundary - time)));
      }
    }

    timer = setTimeout(updateTime, 0);
    document.addEventListener("visibilitychange", updateTime);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", updateTime);
    };
  }, [banners, initialTime, nextStartsAt, router]);

  useEffect(() => {
    if (paused || !canRotate) return;

    const timer = setInterval(() => {
      if (document.hidden || slideRef.current?.matches(":hover, :focus-within")
        || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      setSelected((previous) => {
        const position = Math.max(0, available.findIndex(({ id }) => id === previous));
        return available[(position + 1) % available.length].id;
      });
    }, slideInterval);
    return () => clearInterval(timer);
  }, [available, canRotate, paused]);

  function move(direction: -1 | 1) {
    const next = (selectedIndex + direction + available.length) % available.length;
    setSelected(available[next].id);
    setPaused(true);
  }

  if (!current) return children;

  return (
    <>
      <h1 className={styles.heading}>Banner Beranda Disdukcapil Kota Serang</h1>
      <div className={styles.frame} ref={slideRef}>
        <div
          className={`hero-banner hero-banner-split ${styles.campaign}`}
          aria-live={paused ? "polite" : "off"}
        >
          <div className={styles.artwork} key={current.id}>
            <Image
              unoptimized
              src={current.image}
              alt=""
              fill
              className={styles.backdrop}
            />
            <Image
              unoptimized
              src={current.image}
              alt={current.title}
              width={1950}
              height={600}
              sizes="(max-width: 1280px) 100vw, 1240px"
              className={styles.image}
              preload
            />
          </div>
        </div>
        <div className={styles.reference}>{children}</div>
      </div>

      {canRotate && (
        <div className={styles.controls}>
          <button type="button" className="btn outline sm" aria-label="Banner sebelumnya" onClick={() => move(-1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`btn outline sm ${styles.autoplay}`}
            aria-label={paused ? "Jalankan slideshow banner" : "Jeda slideshow banner"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
          <button type="button" className="btn outline sm" aria-label="Banner berikutnya" onClick={() => move(1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
