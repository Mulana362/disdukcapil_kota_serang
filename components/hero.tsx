import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { ScheduledBanner } from "@/lib/banner-schedule";
import { HeroSlideshow } from "./hero-slideshow";

export function Hero({
  banners,
  initialTime,
  nextStartsAt,
}: {
  banners: ScheduledBanner[];
  initialTime: number;
  nextStartsAt: number | null;
}) {
  return (
    <section className="hero-outer" aria-label="Banner Beranda">
      <div className="wrap">
        {banners.length || nextStartsAt !== null ? (
          <HeroSlideshow banners={banners} initialTime={initialTime} nextStartsAt={nextStartsAt}>
            <DefaultHero />
          </HeroSlideshow>
        ) : (
          <DefaultHero />
        )}
      </div>
    </section>
  );
}

function DefaultHero() {
  return (
    <div className="hero-banner hero-banner-split">
      {/* Full-Bleed Disdukcapil Kota Serang Interior Service Hall Background */}
      <Image
        unoptimized
        src="/images/banner-loket-disdukcapil.jpg?v=1"
        alt="Ruang Pelayanan Dinas Kependudukan dan Pencatatan Sipil Kota Serang"
        fill
        sizes="(max-width: 1280px) 100vw, 1240px"
        className="hero-bg-photo"
        priority
      />
      <div className="hero-bg-scrim" aria-hidden="true" />

      {/* Left Institutional Copy & Primary Civic Actions */}
      <div className="hero-main">
        <div className="hero-eyebrow">
          <span>DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL • KOTA SERANG</span>
        </div>

        <h1>
          Informasi Administrasi Kependudukan Kota Serang
        </h1>

        <p className="hero-lead">
          Temukan informasi mengenai profil dinas, jenis pelayanan,
          persyaratan dokumen, prosedur administrasi kependudukan, serta
          informasi publik Disdukcapil Kota Serang.
        </p>

        <div className="hero-actions">
          <Link className="btn white-solid" href="/layanan" prefetch={true}>
            Jelajahi Layanan <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link className="btn outline-light" href="/profil" prefetch={true}>
            Profil Dinas
          </Link>
        </div>
      </div>
    </div>
  );
}
