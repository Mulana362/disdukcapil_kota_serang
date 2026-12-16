import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ImageIcon } from "lucide-react";
import { dateLabel, isVideoMedia, safeLink } from "@/lib/cms";
import type { publishedGalleryItems } from "@/lib/gallery";
import { Empty } from "@/components/public-ui";
import styles from "./infographic-gallery.module.css";

export function InfographicGallery({
  items,
  heading = "h3",
}: {
  items: Awaited<ReturnType<typeof publishedGalleryItems>>;
  heading?: "h2" | "h3";
}) {
  if (!items?.length) {
    return (
      <Empty
        text={
          items
            ? "Belum ada infografis yang dipublikasikan."
            : "Galeri belum dapat dimuat."
        }
      />
    );
  }

  const Heading = heading;
  return (
    <div className={styles.grid} aria-label="Galeri Infografis Disdukcapil Kota Serang">
      {items.map((item) => {
        const href = `/galeri/${encodeURIComponent(item.slug)}`;
        const image = safeLink(item.image);
        const video = isVideoMedia(item.link) ? safeLink(item.link) : undefined;

        return (
          <article className={`card ${styles.card}`} key={item.id}>
            {video ? (
              <div className={styles.media}>
                <video
                  src={video}
                  poster={image}
                  controls
                  playsInline
                  preload="none"
                  aria-label={item.title}
                />
              </div>
            ) : image ? (
              <Link
                href={href}
                className={styles.media}
                prefetch={false}
                aria-label={`Lihat detail infografis ${item.title}`}
              >
                <Image
                  unoptimized
                  src={image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 520px) 84vw, (max-width: 900px) 44vw, 270px"
                  className={styles.posterImg}
                />
              </Link>
            ) : (
              <div className={styles.placeholder}>
                <ImageIcon size={24} aria-hidden="true" />
                <span>Media belum tersedia</span>
              </div>
            )}

            <div className={styles.content}>
              {(item.eventDate || item.subtitle) && (
                <div className={styles.meta}>
                  {item.eventDate && (
                    <time dateTime={item.eventDate.toISOString()}>
                      {dateLabel(item.eventDate)}
                    </time>
                  )}
                  {item.subtitle && (
                    <span className={styles.category}>{item.subtitle}</span>
                  )}
                </div>
              )}
              <Heading className={styles.title}>{item.title}</Heading>
              {item.body && <p className={styles.description}>{item.body}</p>}
              <div className={`entry-card-footer ${styles.footer}`}>
                <Link className="text-link" href={href} prefetch={false}>
                  Lihat Detail <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
