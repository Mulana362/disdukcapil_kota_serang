"use client";

import { useState, useRef } from "react";
import {
  ImagePlus,
  FileUp,
  Film,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Sparkles,
} from "lucide-react";

export function Field({
  label,
  name,
  value,
  required = false,
  type = "text",
  max = 255,
  placeholder,
  hint,
  listId,
}: {
  label: string;
  name: string;
  value?: string | number | null;
  required?: boolean;
  type?: string;
  max?: number;
  placeholder?: string;
  hint?: string;
  listId?: string;
}) {
  return (
    <label className="cms-field">
      <span className="cms-field-label">
        {label}
        {required && <em className="cms-req">*</em>}
      </span>
      <input
        type={type}
        name={name}
        defaultValue={value ?? ""}
        placeholder={placeholder}
        required={required}
        maxLength={type === "number" || type === "date" ? undefined : max}
        min={type === "number" ? 0 : undefined}
        list={listId}
      />
      {hint && <small className="cms-field-hint">{hint}</small>}
    </label>
  );
}

export function Area({
  label,
  name,
  value,
  required = false,
  rows = 5,
  placeholder,
}: {
  label: string;
  name: string;
  value?: string | null;
  required?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="cms-field">
      <span className="cms-field-label">
        {label}
        {required && <em className="cms-req">*</em>}
      </span>
      <textarea
        name={name}
        defaultValue={value ?? ""}
        placeholder={placeholder}
        required={required}
        rows={rows}
        maxLength={50000}
      />
    </label>
  );
}

async function optimizeImageClient(file: File): Promise<File> {
  // Skip small files (< 220 KB) that are already compact WebP/JPEG
  if (file.size < 220 * 1024 && file.type === "image/webp") {
    return file;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    const tempUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(tempUrl);
      const maxDim = 1600;
      let { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h) {
        resolve(file);
        return;
      }

      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          const optimized = new File([blob], `${baseName}.webp`, {
            type: "image/webp",
            lastModified: Date.now(),
          });
          resolve(optimized);
        },
        "image/webp",
        0.84,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      resolve(file);
    };

    img.src = tempUrl;
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function ImageUploadField({
  currentImage,
  label = "Foto / Gambar Visual (JPG, PNG, WebP • Maks. 8 MB)",
  allowClear = true,
  onProcessedFile,
}: {
  currentImage?: string | null;
  label?: string;
  allowClear?: boolean;
  onProcessedFile?: (file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [optNote, setOptNote] = useState<string>("");
  const [fileError, setFileError] = useState<string>("");
  const [clearExisting, setClearExisting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError("");
    setOptNote("");
    if (!file) {
      setPreviewUrl(null);
      setFileName("");
      onProcessedFile?.(null);
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setFileError(
        "Ukuran berkas melebihi batas. Silakan pilih foto beresolusi wajar (maks. 8 MB setelah kompresi).",
      );
      e.target.value = "";
      setPreviewUrl(null);
      setFileName("");
      onProcessedFile?.(null);
      return;
    }

    const originalSize = file.size;
    const processed = await optimizeImageClient(file);

    if (processed.size > 8 * 1024 * 1024) {
      setFileError("Ukuran berkas melebihi batas maksimal 8 MB.");
      if (inputRef.current) inputRef.current.value = "";
      setPreviewUrl(null);
      setFileName("");
      onProcessedFile?.(null);
      return;
    }

    if (processed !== file && inputRef.current && typeof DataTransfer !== "undefined") {
      try {
        const dt = new DataTransfer();
        dt.items.add(processed);
        inputRef.current.files = dt.files;
        setOptNote(
          `Dioptimalkan otomatis: ${formatBytes(originalSize)} → ${formatBytes(processed.size)}`,
        );
      } catch {
        // Browser fallback keeps original file
      }
    }

    setFileName(`${processed.name} (${formatBytes(processed.size)})`);
    setClearExisting(false);
    const objectUrl = URL.createObjectURL(processed);
    setPreviewUrl(objectUrl);
    onProcessedFile?.(processed);
  };

  const activeImage = previewUrl || (!clearExisting ? currentImage : null);

  return (
    <div className="cms-upload-card">
      <span className="cms-field-label">{label}</span>

      <div className="cms-upload-grid">
        <label className="cms-upload-dropzone">
          <input
            ref={inputRef}
            name="photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="cms-upload-input"
          />
          <span className="cms-upload-icon" aria-hidden="true">
            <ImagePlus size={22} />
          </span>
          <span className="cms-upload-title">
            {fileName ? "Ganti Berkas Foto" : "Klik untuk Memilih Foto"}
          </span>
          <span className="cms-upload-sub">
            {fileName || "Otomatis dikompresi ke WebP ringan tanpa mengurangi ketajaman"}
          </span>
        </label>

        {activeImage && (
          <div className="cms-upload-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={activeImage} alt="Pratinjau foto" className="cms-upload-thumb" />
            <div className="cms-upload-preview-meta">
              <span className="cms-upload-status">
                <CheckCircle2 size={14} aria-hidden="true" />
                {previewUrl ? "Foto baru siap disimpan" : "Foto tersimpan saat ini"}
              </span>
              {optNote && (
                <small
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    color: "var(--royal-bright)",
                    fontWeight: 600,
                  }}
                >
                  <Sparkles size={12} aria-hidden="true" /> {optNote}
                </small>
              )}
              {allowClear && currentImage && !previewUrl && (
                <label className="cms-clear-toggle">
                  <input
                    type="checkbox"
                    name="clearImage"
                    checked={clearExisting}
                    onChange={(e) => setClearExisting(e.target.checked)}
                  />
                  <Trash2 size={13} aria-hidden="true" />
                  <span>Hapus foto ini saat disimpan</span>
                </label>
              )}
            </div>
          </div>
        )}
      </div>

      {clearExisting && !previewUrl && (
        <input type="hidden" name="clearImage" value="on" />
      )}

      {fileError && (
        <p className="cms-upload-error" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{fileError}</span>
        </p>
      )}
    </div>
  );
}

export function VideoUploadField({
  currentVideo,
}: {
  currentVideo?: string | null;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [fileError, setFileError] = useState<string>("");
  const [clearExisting, setClearExisting] = useState(false);

  const existingIsVideo = Boolean(
    currentVideo && /\.(mp4|webm)$/i.test(currentVideo),
  );

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError("");
    if (!file) {
      setPreviewUrl(null);
      setFileName("");
      return;
    }

    const lower = file.name.toLowerCase();
    const validType =
      file.type === "video/mp4" ||
      file.type === "video/webm" ||
      lower.endsWith(".mp4") ||
      lower.endsWith(".webm");

    if (!validType) {
      setFileError("Format video tidak didukung. Gunakan berkas video MP4 atau WebM.");
      e.target.value = "";
      setPreviewUrl(null);
      setFileName("");
      return;
    }

    if (file.size > 40 * 1024 * 1024) {
      setFileError(
        "Ukuran video melebihi batas maksimal 40 MB agar pemutaran website tetap ringan.",
      );
      e.target.value = "";
      setPreviewUrl(null);
      setFileName("");
      return;
    }

    setFileName(`${file.name} (${formatBytes(file.size)})`);
    setClearExisting(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const activeVideo =
    previewUrl || (!clearExisting && existingIsVideo ? currentVideo : null);

  return (
    <div className="cms-upload-card">
      <span className="cms-field-label">
        Video Dokumentasi Opsional (MP4 / WebM • Maks. 40 MB • Streaming Cepat)
      </span>

      <div className="cms-upload-grid">
        <label className="cms-upload-dropzone">
          <input
            name="video"
            type="file"
            accept="video/mp4,video/webm,.mp4,.webm"
            onChange={handleVideoChange}
            className="cms-upload-input"
          />
          <span className="cms-upload-icon" aria-hidden="true">
            <Film size={22} />
          </span>
          <span className="cms-upload-title">
            {fileName ? "Ganti Berkas Video" : "Klik untuk Memilih Video (MP4 / WebM)"}
          </span>
          <span className="cms-upload-sub">
            {fileName || "Kosongkan bila dokumentasi ini hanya berupa foto"}
          </span>
        </label>

        {activeVideo && (
          <div className="cms-upload-preview" style={{ flexDirection: "column", alignItems: "stretch" }}>
            <video
              src={activeVideo}
              controls
              preload="metadata"
              playsInline
              style={{
                width: "100%",
                maxHeight: "160px",
                borderRadius: "8px",
                background: "#14161A",
                objectFit: "cover",
              }}
            />
            <div className="cms-upload-preview-meta">
              <span className="cms-upload-status">
                <CheckCircle2 size={14} aria-hidden="true" />
                {previewUrl ? "Video baru siap diunggah" : "Video dokumentasi tersimpan"}
              </span>
              {existingIsVideo && !previewUrl && (
                <label className="cms-clear-toggle">
                  <input
                    type="checkbox"
                    name="clearVideo"
                    checked={clearExisting}
                    onChange={(e) => setClearExisting(e.target.checked)}
                  />
                  <Trash2 size={13} aria-hidden="true" />
                  <span>Hapus video ini saat disimpan</span>
                </label>
              )}
            </div>
          </div>
        )}
      </div>

      {clearExisting && !previewUrl && (
        <input type="hidden" name="clearVideo" value="on" />
      )}

      {fileError && (
        <p className="cms-upload-error" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{fileError}</span>
        </p>
      )}
    </div>
  );
}

export function PdfUploadField({
  currentLink,
}: {
  currentLink?: string | null;
}) {
  const [fileName, setFileName] = useState<string>("");
  const [fileError, setFileError] = useState<string>("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError("");
    if (!file) {
      setFileName("");
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFileError("Berkas yang dipilih harus berupa dokumen PDF (.pdf).");
      e.target.value = "";
      setFileName("");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFileError("Ukuran dokumen PDF melebihi batas maksimal 8 MB.");
      e.target.value = "";
      setFileName("");
      return;
    }
    setFileName(`${file.name} (${(file.size / 1024).toFixed(0)} KB)`);
  };

  const validCurrent = currentLink && currentLink !== "#" ? currentLink : null;

  return (
    <div className="cms-upload-card">
      <span className="cms-field-label">Unggah Dokumen PDF Resmi (Format .PDF • Maks. 8 MB)</span>

      <div className="cms-upload-grid">
        <label className="cms-upload-dropzone">
          <input
            name="pdf"
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            className="cms-upload-input"
          />
          <span className="cms-upload-icon" aria-hidden="true">
            <FileUp size={22} />
          </span>
          <span className="cms-upload-title">
            {fileName ? "Ganti Berkas PDF" : "Klik untuk Memilih Dokumen PDF"}
          </span>
          <span className="cms-upload-sub">
            {fileName || "PDF yang diunggah otomatis menggantikan tautan unduhan"}
          </span>
        </label>

        {validCurrent && (
          <div className="cms-upload-preview">
            <div className="cms-upload-preview-meta">
              <span className="cms-upload-status">
                <CheckCircle2 size={14} aria-hidden="true" />
                {fileName ? "PDF baru akan menggantikan dokumen ini" : "Dokumen aktif tersimpan"}
              </span>
              <small style={{ wordBreak: "break-all", color: "var(--text-secondary)" }}>
                {validCurrent}
              </small>
              <a
                href={validCurrent.startsWith("/media/") ? `${validCurrent}?preview=1` : validCurrent}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
                style={{ fontSize: "0.8rem", marginTop: "4px" }}
              >
                <ExternalLink size={13} aria-hidden="true" /> Pratinjau / Uji Dokumen Saat Ini
              </a>
            </div>
          </div>
        )}
      </div>

      {fileError && (
        <p className="cms-upload-error" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{fileError}</span>
        </p>
      )}
    </div>
  );
}
