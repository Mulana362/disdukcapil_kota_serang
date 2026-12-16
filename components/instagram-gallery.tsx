import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import type { GalleryDocItem } from "@/components/gallery-showcase";
import type { InstagramPost } from "@/lib/instagram";
import { dateLabel, isVideoMedia, safeLink } from "@/lib/cms";
import styles from "./instagram-gallery.module.css";

const publicationDate = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "Asia/Jakarta",
});

export function InstagramLink({ href }: { href: string }) {
  return (
    <a className="text-link" href={href} target="_blank" rel="noopener noreferrer">
      Lihat di Instagram <ExternalLink size={15} aria-hidden="true" />
    </a>
  );
}

export function ManualGalleryCard({ item, compact = false }: { item: GalleryDocItem; compact?: boolean }) {
  const href = `/galeri/${item.slug}`;
  const image = safeLink(item.image);
  const video = isVideoMedia(item.link) ? safeLink(item.link) : undefined;

  return (
    <article className={`card entry-card ${styles.post}`}>
      <div className={styles.media}>
        {video ? (
          <div className={styles.frame}>
            <video src={video} poster={image} controls playsInline preload="metadata" aria-label={item.title} />
          </div>
        ) : image && (
          <Link href={href} className={styles.frame}>
            <Image
              unoptimized
              src={image}
              alt={item.title}
              fill
              sizes="(max-width: 700px) 95vw, (max-width: 1050px) 48vw, 440px"
            />
          </Link>
        )}
      </div>
      <div className="card-body">
        {item.eventDate && <p className="meta">{dateLabel(item.eventDate)}</p>}
        <h3>{item.title}</h3>
        {item.body && <p className={compact ? `line-clamp-2 ${styles.caption}` : styles.caption}>{item.body}</p>}
        <div className="entry-card-footer">
          <Link className="text-link" href={href}>Selengkapnya <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </div>
    </article>
  );
}

export function InstagramCard({ post, compact = false }: { post: InstagramPost; compact?: boolean }) {
  const media = post.type === "CAROUSEL_ALBUM" && post.children.length ? post.children : [post];
  const label = post.caption.trim().split("\n")[0]?.slice(0, 110) || "Publikasi Disdukcapil Kota Serang";

  return (
    <article className={`card entry-card ${styles.post}`}>
      <div
        className={styles.media}
        tabIndex={media.length > 1 ? 0 : undefined}
        role={media.length > 1 ? "region" : undefined}
        aria-label={media.length > 1 ? `Carousel Instagram, ${media.length} media` : undefined}
      >
        {media.map((item, index) => {
          const image = item.type === "VIDEO" ? item.thumbnailUrl : item.mediaUrl;
          const mediaLabel = media.length > 1 ? `${label} (${index + 1}/${media.length})` : label;
          return (
            <div key={item.id} className={styles.frame}>
              {item.type === "VIDEO" && item.mediaUrl ? (
                <video
                  src={item.mediaUrl}
                  poster={item.thumbnailUrl ?? undefined}
                  controls
                  preload="none"
                  playsInline
                  aria-label={mediaLabel}
                />
              ) : image ? (
                <Image
                  unoptimized
                  src={image}
                  alt={mediaLabel}
                  fill
                  sizes="(max-width: 700px) 95vw, (max-width: 1050px) 48vw, 440px"
                />
              ) : (
                <a className={styles.mediaLink} href={post.permalink} target="_blank" rel="noopener noreferrer">
                  Lihat media di Instagram
                </a>
              )}
            </div>
          );
        })}
      </div>
      <div className="card-body">
        <time className="meta" dateTime={post.timestamp}>{publicationDate.format(new Date(post.timestamp))}</time>
        {media.length > 1 && <p className="meta">{media.length} media · Geser untuk melihat lainnya</p>}
        {post.caption && <p className={compact ? `line-clamp-2 ${styles.caption}` : styles.caption}>{post.caption}</p>}
        <div className="entry-card-footer"><InstagramLink href={post.permalink} /></div>
      </div>
    </article>
  );
}
