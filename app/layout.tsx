import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#2B2E35",
};

export const metadata: Metadata = {
  title: {
    default: "Disdukcapil Kota Serang — Portal Informasi Administrasi Kependudukan",
    template: "%s | Disdukcapil Kota Serang",
  },
  description:
    "Portal informasi resmi Dinas Kependudukan dan Pencatatan Sipil Kota Serang mengenai profil dinas, jenis pelayanan, persyaratan dokumen, prosedur administrasi kependudukan, serta informasi publik.",
  robots: { index: false, follow: false },
  icons: {
    icon: "/images/logo-kota-serang.png",
    apple: "/images/logo-kota-serang.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
