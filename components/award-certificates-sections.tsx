import type { CertificateScope } from "@/generated/prisma/enums";
import { publishedCertificates } from "@/lib/certificates";
import { SectionTitle } from "./public-ui";
import { AwardCertificatesGallery } from "./award-certificates-gallery";

export async function OpdCertificatesSection() {
  const items = await publishedCertificates("OPD");

  return (
    <section
      className="surface-white section"
      id="sertifikat-penghargaan-opd"
      style={{ borderBottom: "1px solid var(--border-light)" }}
    >
      <div className="wrap">
        <SectionTitle
          eyebrow="CAPAIAN & APRESIASI KINERJA"
          title="Sertifikat Penghargaan Disdukcapil Kota Serang"
          description="Dokumentasi piagam dan sertifikat penghargaan resmi atas penyelenggaraan pelayanan publik di lingkungan Pemerintah Kota Serang."
        />
        <AwardCertificatesGallery
          items={items}
          emptyText="Dokumen sertifikat penghargaan resmi Disdukcapil belum diunggah pada sistem manajemen konten."
        />
      </div>
    </section>
  );
}

export async function LeaderCertificatesSection({
  slug,
  subtitle,
  title,
}: {
  slug: string;
  subtitle?: string | null;
  title: string;
}) {
  const isWakil =
    slug === "wakil-wali-kota-serang" ||
    /^wakil\s+wali\s*kota\b/i.test(subtitle?.trim() || "");
  const scope: CertificateScope = isWakil ? "WAKIL_WALI_KOTA" : "WALI_KOTA";
  const roleLabel = isWakil ? "Wakil Wali Kota Serang" : "Wali Kota Serang";
  const items = await publishedCertificates(scope);

  return (
    <div style={{ marginTop: "36px" }}>
      <SectionTitle
        eyebrow="PENGHARGAAN & APRESIASI RESMI"
        title={`Sertifikat Penghargaan ${roleLabel}`}
        description={`Dokumentasi sertifikat penghargaan yang diterima oleh ${title}. Klik gambar sertifikat untuk melihat ukuran penuh.`}
      />
      <AwardCertificatesGallery
        items={items}
        emptyText={`Dokumen sertifikat penghargaan resmi untuk ${roleLabel} belum diunggah pada sistem manajemen konten.`}
      />
    </div>
  );
}
