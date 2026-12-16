import Link from "next/link";
import { AlertCircle, CheckCircle2, Info, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  allCertificatesAdmin,
  certificateScopeLabels,
} from "@/lib/certificates";
import { AdminCertificateForm } from "@/components/admin-certificate-form";
import { AdminCertificateTable } from "@/components/admin-certificate-table";

export const dynamic = "force-dynamic";

const certErrors: Record<string, string> = {
  wajib: "Lengkapi kategori penerima, nama penghargaan, pemberi penghargaan, dan tahun yang valid.",
  gambar: "Unggah berkas gambar sertifikat asli (JPG, PNG, atau WebP) sebelum menyimpan.",
  ukuran: "Ukuran berkas gambar sertifikat melebihi batas maksimal 8 MB.",
  format: "Format gambar tidak didukung. Gunakan berkas JPG, PNG, atau WebP.",
  hilang: "Data sertifikat tidak ditemukan. Muat ulang halaman.",
  hapus: "Gagal menghapus data sertifikat.",
  "1": "Gagal menyimpan sertifikat. Periksa kembali isian formulir.",
};

export default async function AdminSertifikatPage({
  searchParams,
}: {
  searchParams: Promise<{
    new?: string;
    edit?: string;
    ok?: string;
    error?: string;
  }>;
}) {
  await requireUser(["ADMIN"]);
  const q = await searchParams;
  const rows = await allCertificatesAdmin();
  const editItem = q.edit
    ? rows.find((r) => r.id === Number(q.edit))
    : undefined;
  const adding = q.new === "1" || Boolean(editItem);

  return (
    <>
      <div className="admin-page-header">
        <div>
          <div className="eyebrow">MANAJEMEN PENGHARGAAN RESMI</div>
          <h1>Sertifikat Penghargaan Pimpinan &amp; OPD</h1>
          <p>
            {rows.length} dokumen sertifikat penghargaan terdaftar pada sistem CMS (khusus Admin).
          </p>
        </div>
        {!adding && (
          <Link className="btn primary" href="/admin/sertifikat?new=1">
            <Plus size={17} aria-hidden="true" /> Tambah Sertifikat
          </Link>
        )}
      </div>

      {q.ok && (
        <div className="cms-alert cms-alert-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            {q.ok === "deleted"
              ? "Data sertifikat berhasil dihapus dari portal publik."
              : "Dokumen sertifikat penghargaan berhasil disimpan dan diperbarui."}
          </span>
        </div>
      )}

      {q.error && (
        <div className="cms-alert cms-alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{certErrors[q.error] || certErrors["1"]}</span>
        </div>
      )}

      <div className="cms-info-banner">
        <Info size={17} aria-hidden="true" />
        <span>
          Unggah pindaian/foto <strong>dokumen sertifikat penghargaan asli</strong>. Pilih kategori{" "}
          <strong>OPD Disdukcapil / Pemkot Serang</strong> untuk tampil di Beranda, atau{" "}
          <strong>Wali Kota / Wakil Wali Kota</strong> untuk tampil pada halaman detail profil masing-masing pimpinan.
        </span>
      </div>

      {adding && (
        <AdminCertificateForm
          key={editItem ? `edit-${editItem.id}` : "new"}
          editItem={editItem}
          scopeLabels={certificateScopeLabels}
        />
      )}

      <AdminCertificateTable rows={rows} />
    </>
  );
}
