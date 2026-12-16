import Link from "next/link";
import { PageHeading } from "@/components/public-ui";
import { InformasiTabs } from "@/components/subnav-tabs";
import { InfographicGallery } from "@/components/infographic-gallery";
import { publishedGalleryItems } from "@/lib/gallery";

export const revalidate = 60;
export const metadata = { title: "Galeri Infografis" };

export default async function GalleryPage() {
  const items = await publishedGalleryItems();

  return (
    <>
      <PageHeading title="Galeri Infografis" />
      <section className="wrap section">
        <InformasiTabs />
        <p className="mb-4">
          <Link href="/galeri/arsip" className="text-link">Arsip Dokumentasi</Link>
        </p>
        <InfographicGallery items={items} heading="h2" />
      </section>
    </>
  );
}
