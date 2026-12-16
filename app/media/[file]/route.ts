import { open, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { currentUser } from "@/lib/auth";
import { uploadDir } from "@/lib/upload";

const contentTypes = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
  mp4: "video/mp4",
  webm: "video/webm",
} as const;

function unavailableMedia(message: string, status: 404 | 503, headOnly = false) {
  return new Response(headOnly ? null : message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function serveVideo(
  request: Request,
  filePath: string,
  mimeType: string,
  isPublished: boolean,
  headOnly: boolean,
) {
  const fileStat = await stat(filePath);
  const totalSize = fileStat.size;
  const cacheControl = isPublished ? "public, max-age=86400" : "private, no-store";
  const rangeHeader = request.headers.get("range");

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-", 2);
    const start = startStr ? Number.parseInt(startStr, 10) : 0;
    const maxChunk = 2 * 1024 * 1024; // 2 MB streaming chunks for fast mobile playback
    const requestedEnd = endStr
      ? Number.parseInt(endStr, 10)
      : Math.min(start + maxChunk - 1, totalSize - 1);
    const end = Math.min(requestedEnd, totalSize - 1);

    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      start >= totalSize ||
      end < start
    ) {
      return new Response(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${totalSize}`,
          "Accept-Ranges": "bytes",
        },
      });
    }

    const chunkSize = end - start + 1;
    const headers = new Headers({
      "Content-Type": mimeType,
      "Content-Range": `bytes ${start}-${end}/${totalSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": String(chunkSize),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": cacheControl,
    });

    if (headOnly) {
      return new Response(null, { status: 206, headers });
    }

    const handle = await open(filePath, "r");
    try {
      const buffer = Buffer.allocUnsafe(chunkSize);
      const { bytesRead } = await handle.read(buffer, 0, chunkSize, start);
      const slice = bytesRead === chunkSize ? buffer : buffer.subarray(0, bytesRead);
      headers.set("Content-Length", String(slice.byteLength));
      return new Response(new Uint8Array(slice), { status: 206, headers });
    } finally {
      await handle.close();
    }
  }

  const headers = new Headers({
    "Content-Type": mimeType,
    "Accept-Ranges": "bytes",
    "Content-Length": String(totalSize),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": cacheControl,
  });

  if (headOnly) {
    return new Response(null, { status: 200, headers });
  }

  const bytes = await readFile(filePath);
  return new Response(new Uint8Array(bytes), { status: 200, headers });
}

async function serveMedia(request: Request, file: string, headOnly: boolean) {
  const match = /^[0-9a-f-]{36}\.(png|jpg|webp|pdf|mp4|webm)$/.exec(file);
  if (!match) return new Response(null, { status: 404 });

  const extension = match[1] as keyof typeof contentTypes;
  const filePath = join(uploadDir(), file);

  if (extension === "mp4" || extension === "webm") {
    let isPublished = false;
    try {
      const { prisma } = await import("@/lib/prisma");
      const entry = await prisma.contentEntry.findFirst({
        where: { link: `/media/${file}` },
        orderBy: [{ status: "asc" }, { id: "asc" }],
        select: { status: true },
      });
      if (!entry) return unavailableMedia("Video dokumentasi tidak ditemukan.", 404, headOnly);

      isPublished = entry.status === "PUBLISHED";
      if (!isPublished) {
        const cmsUser = await currentUser();
        if (!cmsUser) return unavailableMedia("Video dokumentasi belum dipublikasikan.", 404, headOnly);
      }
    } catch {
      return unavailableMedia("Layanan media sementara tidak tersedia.", 503, headOnly);
    }

    try {
      return await serveVideo(request, filePath, contentTypes[extension], isPublished, headOnly);
    } catch {
      return unavailableMedia("Berkas video tidak ditemukan.", 404, headOnly);
    }
  }

  const headers = new Headers({
    "Content-Type": contentTypes[extension],
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=86400",
  });

  if (extension === "pdf") {
    try {
      const { prisma } = await import("@/lib/prisma");
      const entry = await prisma.contentEntry.findFirst({
        where: { link: `/media/${file}` },
        orderBy: [{ status: "asc" }, { id: "asc" }],
        select: { slug: true, status: true },
      });

      if (!entry) return unavailableMedia("Dokumen PDF belum tersedia.", 404, headOnly);

      if (entry.status !== "PUBLISHED") {
        const cmsUser = await currentUser();
        if (!cmsUser) return unavailableMedia("Dokumen PDF belum tersedia.", 404, headOnly);
      }

      const filename = /^[a-z0-9-]+$/.test(entry.slug) ? entry.slug : "dokumen-resmi";
      const reqUrl = new URL(request.url);
      const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
      const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").toLowerCase();
      const isTrustedOrigin =
        proto === "https" ||
        reqUrl.protocol === "https:" ||
        host.startsWith("localhost") ||
        host.startsWith("127.0.0.1");
      const forceDownload = reqUrl.searchParams.get("download") === "1" && isTrustedOrigin;

      headers.set(
        "Content-Disposition",
        `${forceDownload ? "attachment" : "inline"}; filename="${filename}.pdf"`,
      );
      headers.set("Cache-Control", entry.status === "PUBLISHED" ? "private, max-age=300" : "no-store");
    } catch {
      return unavailableMedia("Layanan unduhan sementara tidak tersedia.", 503, headOnly);
    }
  }

  try {
    const bytes = await readFile(filePath);
    headers.set("Content-Length", String(bytes.byteLength));
    return new Response(headOnly ? null : new Uint8Array(bytes), { headers });
  } catch {
    return extension === "pdf"
      ? unavailableMedia("Dokumen PDF belum tersedia.", 404, headOnly)
      : new Response(null, { status: 404 });
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  return serveMedia(request, file, false);
}

export async function HEAD(
  request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  return serveMedia(request, file, true);
}
