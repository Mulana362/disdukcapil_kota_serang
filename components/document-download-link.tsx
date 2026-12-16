"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const emptySubscribe = () => () => {};

function getClientSecureSnapshot(): boolean {
  return typeof window !== "undefined" && Boolean(window.isSecureContext);
}

function getServerSecureSnapshot(): boolean {
  return false;
}

/**
 * Tautan unduhan dokumen cerdas:
 * - Pada origin tepercaya (https:// atau http://localhost): langsung mengunduh berkas (.pdf) 1 klik.
 * - Pada IP jaringan lokal HTTP (mis. http://192.168.x.x:3000): membuka berkas secara inline pada
 *   penampil PDF bawaan browser sehingga tidak diblokir peringatan "Download tidak aman diblokir"
 *   oleh Google Chrome, dan tetap dapat disimpan/dicetak dengan aman dari toolbar PDF.
 */
export function DocumentDownloadLink({
  href,
  className,
  filename,
  children,
}: {
  href: string;
  className: string;
  filename?: string;
  children: ReactNode;
}) {
  const isSecureOrigin = useSyncExternalStore(
    emptySubscribe,
    getClientSecureSnapshot,
    getServerSecureSnapshot,
  );

  const local = href.startsWith("/");
  const cleanName =
    filename && /^[a-zA-Z0-9._-]+$/.test(filename)
      ? filename.endsWith(".pdf")
        ? filename
        : `${filename}.pdf`
      : undefined;

  if (local && isSecureOrigin) {
    const downloadHref =
      href.startsWith("/media/") && !href.includes("?")
        ? `${href}?download=1`
        : href;

    return (
      <a className={className} href={downloadHref} download={cleanName || ""}>
        {children}
      </a>
    );
  }

  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}
