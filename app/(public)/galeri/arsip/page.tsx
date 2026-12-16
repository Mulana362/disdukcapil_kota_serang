import { Empty, PageHeading } from "@/components/public-ui";
import { GalleryShowcase } from "@/components/gallery-showcase";
import { InformasiTabs } from "@/components/subnav-tabs";
import { publishedGalleryItems } from "@/lib/gallery";

export const revalidate = 30;

export default async function GalleryArchivePage() {
  const items = await publishedGalleryItems();

  return (
    <>
      <PageHeading
        title="Arsip Dokumentasi"
        breadcrumbs={[{ label: "Galeri Infografis", href: "/galeri" }, { label: "Arsip Dokumentasi" }]}
      />
      <section className="wrap section">
        <InformasiTabs />
        {items?.length ? (
          <GalleryShowcase items={items} />
        ) : (
          <Empty text={items ? "Belum ada dokumentasi yang dipublikasikan." : "Arsip dokumentasi belum dapat dimuat."} />
        )}
      </section>
    </>
  );
}
