"use client";

import { useActionState, useCallback, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import {
  saveAwardCertificateFormAction,
  type CertificateActionState,
} from "@/lib/actions";
import type { AwardCertificateItem } from "@/lib/certificates";
import { ImageUploadField } from "@/components/admin-fields";

const initialState: CertificateActionState = {};

export function AdminCertificateForm({
  editItem,
  scopeLabels,
}: {
  editItem?: AwardCertificateItem;
  scopeLabels: Record<string, string>;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const submitWithRetainedFile = useCallback(
    async (
      prevState: CertificateActionState,
      formData: FormData,
    ): Promise<CertificateActionState> => {
      const currentPhoto = formData.get("photo");
      if (
        selectedFile &&
        (!currentPhoto ||
          typeof currentPhoto === "string" ||
          currentPhoto.size === 0)
      ) {
        formData.set("photo", selectedFile);
      }
      return saveAwardCertificateFormAction(prevState, formData);
    },
    [selectedFile],
  );

  const [state, formAction, isPending] = useActionState(
    submitWithRetainedFile,
    initialState,
  );

  const [scope, setScope] = useState<string>(editItem?.scope || "OPD");
  const [year, setYear] = useState<string>(
    String(editItem?.year ?? new Date().getFullYear()),
  );
  const [title, setTitle] = useState<string>(editItem?.title ?? "");
  const [issuer, setIssuer] = useState<string>(editItem?.issuer ?? "");
  const [description, setDescription] = useState<string>(
    editItem?.description ?? "",
  );
  const [status, setStatus] = useState<string>(
    editItem?.status || "PUBLISHED",
  );
  const [sortOrder, setSortOrder] = useState<string>(
    String(editItem?.sortOrder ?? 1),
  );

  return (
    <form className="card cms-editor-card" action={formAction}>
      <div className="cms-editor-head">
        <div>
          <span className="eyebrow">
            {editItem ? "MODE PENYUNTINGAN SERTIFIKAT" : "UNGGAH SERTIFIKAT BARU"}
          </span>
          <h2>
            {editItem
              ? `Perbarui: ${editItem.title}`
              : "Tambah Sertifikat Penghargaan Resmi"}
          </h2>
        </div>
        <Link className="btn outline sm" href="/admin/sertifikat">
          <ArrowLeft size={15} aria-hidden="true" /> Kembali ke Daftar
        </Link>
      </div>

      {state.error && (
        <div
          className="cms-alert cms-alert-error"
          role="alert"
          style={{ marginBottom: "16px" }}
        >
          <AlertCircle size={18} aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}

      <input type="hidden" name="id" value={editItem?.id || 0} />
      {editItem?.image && (
        <input type="hidden" name="existingImage" value={editItem.image} />
      )}

      <div className="cms-form-grid-2">
        <label className="cms-field">
          <span className="cms-field-label">
            Kategori Penerima Sertifikat<em className="cms-req">*</em>
          </span>
          <select
            name="scope"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            required
          >
            {Object.entries(scopeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="cms-field">
          <span className="cms-field-label">
            Tahun Penghargaan<em className="cms-req">*</em>
          </span>
          <input
            type="number"
            name="year"
            min={1950}
            max={2100}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            required
          />
        </label>
      </div>

      <div className="cms-form-grid-2">
        <label className="cms-field">
          <span className="cms-field-label">
            Nama Penghargaan / Sertifikat<em className="cms-req">*</em>
          </span>
          <input
            type="text"
            name="title"
            maxLength={255}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Penghargaan Kepatuhan Standar Pelayanan Publik"
            required
          />
        </label>

        <label className="cms-field">
          <span className="cms-field-label">
            Pemberi Penghargaan (Instansi / Kementerian / Lembaga)
            <em className="cms-req">*</em>
          </span>
          <input
            type="text"
            name="issuer"
            maxLength={255}
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            placeholder="Contoh: Kementerian Dalam Negeri Republik Indonesia"
            required
          />
        </label>
      </div>

      <label className="cms-field">
        <span className="cms-field-label">
          Keterangan Singkat Penghargaan (Opsional)
        </span>
        <textarea
          name="description"
          rows={3}
          maxLength={5000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Catatan atau konteks singkat capaian penghargaan resmi..."
        />
      </label>

      <ImageUploadField
        currentImage={editItem?.image}
        allowClear={false}
        onProcessedFile={setSelectedFile}
        label="Unggah Dokumen Gambar Sertifikat Asli (JPG, PNG, WebP • Maks. 8 MB)"
      />

      <div className="cms-publish-box">
        <div className="cms-form-grid-2">
          <label className="cms-field">
            <span className="cms-field-label">Status Publikasi</span>
            <select
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="PUBLISHED">
                PUBLISHED — Tayang langsung di portal publik
              </option>
              <option value="DRAFT">
                DRAFT — Simpan sebagai konsep internal
              </option>
              <option value="ARCHIVED">
                ARCHIVED — Nonaktifkan &amp; simpan ke arsip
              </option>
            </select>
          </label>

          <label className="cms-field">
            <span className="cms-field-label">
              Urutan Tampilan (Angka kecil tampil lebih awal)
            </span>
            <input
              type="number"
              name="sortOrder"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </label>
        </div>
      </div>

      <div className="cms-editor-actions">
        <button type="submit" className="btn primary" disabled={isPending}>
          {isPending ? "Menyimpan Sertifikat..." : "Simpan Sertifikat Penghargaan"}
        </button>
        <Link className="btn outline" href="/admin/sertifikat">
          Batal
        </Link>
      </div>
    </form>
  );
}
