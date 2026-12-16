This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Menjalankan revisi portal

Gunakan Node.js 22.12+ atau 24 LTS, serta file `.env` lokal dengan `DATABASE_URL` database MySQL/MariaDB kamu. Pertahankan `storage/uploads` dari instalasi lama supaya dokumen dan gambar yang sudah diunggah tetap tersedia.

```bash
npm ci
npm run db:migrate
npm run db:generate
npm run dev
```

Untuk database kosong, isi juga `ADMIN_EMAIL` dan `ADMIN_PASSWORD` (minimal 12 karakter) di `.env`, lalu jalankan `npm run admin:init` untuk menyiapkan akun awal dan data contoh.

Jika database lama dibuat oleh `admin:init` versi sebelumnya dan belum punya tabel `_prisma_migrations`, periksa bahwa tabel dari dua migrasi awal sudah tersedia. Setelah mencadangkan database, catat kedua migrasi awal sebagai sudah diterapkan, lalu jalankan `npm run db:migrate`.

```bash
npx prisma migrate resolve --applied 20261124062223_init --config prisma7.config.ts
npx prisma migrate resolve --applied 20261124064059_portal_cms --config prisma7.config.ts
```

Untuk kode verifikasi survei, isi `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USER`, dan `SMTP_PASS` sesuai layanan email yang digunakan. Port bawaan `587` menggunakan STARTTLS. Port `465` menggunakan TLS langsung. Hasil baru masuk ke rekap terverifikasi setelah kode email dikonfirmasi. Nilai dari sebelum fitur ini tetap tersimpan sebagai data historis.

Untuk mengaktifkan unduhan baru melalui CMS, masuk dengan akun Admin, buka **Dokumen & Formulir Publik**, unggah PDF resmi hingga 8 MB, lalu simpan dengan status **Published**.

### Banner Beranda dan Galeri Infografis

Jalankan `npm run db:migrate` dan `npm run db:generate` sebelum memulai versi ini. Migrasi banner menambahkan kolom pada entri yang sudah ada. Unggah gambar dengan desain lengkap di **Admin → Banner Beranda**, lalu atur kategori, urutan, jadwal WIB, dan status aktif. Beranda kembali ke banner pimpinan daerah saat tidak ada banner aktif yang memenuhi jadwal.

ZIP sebelumnya memuat migrasi `20261201194500_district_population_stats` yang kosong. Versi ini membuat tabel statistik hanya jika tabelnya belum ada. Jika basis data mencatat percobaan lama sebagai gagal dengan pesan `Query was empty`, jalankan `npx prisma migrate resolve --rolled-back 20261201194500_district_population_stats --config prisma7.config.ts` sebelum menjalankan ulang migrasi. Jika migrasi sudah berhasil, langsung jalankan `npm run db:migrate` seperti biasa.

Galeri Infografis memakai [Instagram API dengan Instagram Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started). Pengelola akun profesional `@disdukcapilkotaserang` harus mengotorisasi aplikasi Meta dengan izin `instagram_business_basic`. Simpan token Instagram jangka panjang di environment server, misalnya `INSTAGRAM_ACCESS_TOKEN` dalam `.env.local` pada instalasi lokal, dan mulai ulang aplikasi. Perbarui token di server sebelum kedaluwarsa.

Admin bisa melihat status dan menekan **Sinkronkan sekarang** di **Galeri Dokumentasi**. Server Next.js yang terus berjalan memeriksa Meta tiap 15 menit dan membaca hingga 75 publikasi terbaru. Pasang `storage/instagram` pada penyimpanan persisten untuk menyimpan publikasi terakhir. Foto dan video yang sudah diunggah melalui CMS tetap tersedia melalui **Arsip Dokumentasi**. Editor tetap dapat mengelola draf yang diizinkan, dan pengunjung dapat melihat konten publik tanpa login.

### Menjalankan server Next.js

Tombol layanan memakai daftar OPD Disdukcapil di Serang Digital sebagai tujuan bawaan. Untuk membuka layanan tertentu langsung, isi `SERANG_DIGITAL_SERVICE_URLS` di environment server dengan objek JSON yang memetakan slug layanan, seperti `ktp-elektronik` atau `kartu-keluarga`, ke URL HTTPS layanan yang sudah dikonfirmasi permanen di domain `digital.serangkota.go.id`. Mulai ulang Next.js setelah mengubah nilai ini.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
