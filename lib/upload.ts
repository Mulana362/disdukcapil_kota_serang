import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

export const uploadDir = () => join(process.cwd(), "storage", "uploads");

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_PDF_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;

async function storeFile(bytes: Buffer, extension: string) {
  const name = `${randomUUID()}.${extension}`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(join(uploadDir(), name), bytes, { flag: "wx" });
  return `/media/${name}`;
}

export async function uploadImage(file: FormDataEntryValue | null) {
  if (!file || typeof file === "string" || !file.size) return undefined;
  if (file.size > MAX_IMAGE_BYTES) throw new Error("SIZE_LIMIT");
  const b = Buffer.from(await file.arrayBuffer());
  const ext = b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ? "png"
    : b[0] === 255 && b[1] === 216 && b[2] === 255
      ? "jpg"
      : b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP"
        ? "webp"
        : null;
  if (!ext) throw new Error("FORMAT_INVALID");
  return storeFile(b, ext);
}

export async function uploadPdf(file: FormDataEntryValue | null) {
  if (!file || (typeof file !== "string" && !file.size)) return undefined;
  if (typeof file === "string") throw new Error("PDF_FORMAT_INVALID");
  if (file.size > MAX_PDF_BYTES) throw new Error("PDF_SIZE_LIMIT");

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!/^%PDF-\d\.\d[\r\n]/.test(bytes.toString("latin1", 0, 9))) {
    throw new Error("PDF_FORMAT_INVALID");
  }

  return storeFile(bytes, "pdf");
}

function detectVideoExtension(bytes: Buffer): "mp4" | "webm" | null {
  if (bytes.byteLength < 12) return null;

  // ISO BMFF / MP4: bytes 4..8 === "ftyp"
  if (bytes.toString("ascii", 4, 8) === "ftyp") {
    const brand = bytes.toString("ascii", 8, 12);
    // Reject QuickTime-only .mov ("qt  ") so only standard MP4 streams are accepted
    if (brand !== "qt  ") return "mp4";
  }

  // WebM / EBML header: 0x1A 0x45 0xDF 0xA3 + "webm" doctype in header window
  if (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    const headerSlice = bytes.subarray(0, Math.min(bytes.byteLength, 96)).toString("latin1").toLowerCase();
    if (headerSlice.includes("webm")) return "webm";
  }

  return null;
}

export async function uploadVideo(file: FormDataEntryValue | null) {
  if (!file || typeof file === "string" || !file.size) return undefined;
  if (file.size > MAX_VIDEO_BYTES) throw new Error("VIDEO_SIZE_LIMIT");

  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = detectVideoExtension(bytes);
  if (!ext) throw new Error("VIDEO_FORMAT_INVALID");

  return storeFile(bytes, ext);
}
