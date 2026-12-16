export const modules = {
  banner: {
    label: "Banner Beranda",
    title: "Judul Banner",
    subtitle: "Label / Tagline Banner",
    body: "Deskripsi Banner",
    link: "Tautan Tujuan Banner",
  },
  profil: {
    label: "Profil Dinas",
    title: "Judul Bagian Profil",
    subtitle: "Sub-judul / Label Bagian",
    body: "Isi Profil Lengkap (Sejarah / Visi Misi / Tupoksi)",
  },
  pimpinan: {
    label: "Pimpinan Daerah (Wali Kota & Wakil)",
    title: "Nama Lengkap Pejabat",
    subtitle: "Jabatan (Wali Kota Serang / Wakil Wali Kota Serang)",
    body: "Biografi Singkat & Visi Pemerintahan",
    link: "Tautan Sumber Profil",
    value: "Periode Jabatan",
  },
  kepala_dinas: {
    label: "Kepala Dinas (Sambutan & Profil)",
    title: "Nama Lengkap dan Gelar",
    subtitle: "Jabatan (Kepala Dinas Disdukcapil Kota Serang)",
    body: "Teks Sambutan Resmi Kepala Dinas",
    value: "NIP / Periode Jabatan",
  },
  organisasi: {
    label: "Struktur Organisasi",
    title: "Nama Bidang / Unit Kerja",
    subtitle: "Kepala Bidang / Pejabat Penanggung Jawab",
    body: "Profil Bidang",
    link: "Tautan Terkait Bidang",
    value: "Tingkatan Unit (Bidang/Seksi)",
  },
  pengumuman: {
    label: "Pengumuman Resmi",
    title: "Judul Pengumuman",
    subtitle: "Kategori / Nomor Pengumuman",
    body: "Isi Pengumuman Lengkap",
    eventDate: "Tanggal Terbit Pengumuman",
    link: "Tautan Lampiran PDF / Halaman Terkait (Opsional)",
    value: "Status / Masa Berlaku (Opsional)",
  },
  agenda: {
    label: "Agenda Kegiatan",
    title: "Nama Kegiatan",
    subtitle: "Lokasi / Tempat Pelaksanaan",
    body: "Deskripsi Lengkap Acara",
    eventDate: "Tanggal Pelaksanaan",
    value: "Waktu Pelaksanaan (misal: 08:00 - 16:00 WIB)",
    link: "Tautan Informasi Terkait (Opsional)",
  },
  galeri: {
    label: "Galeri Dokumentasi",
    title: "Judul Dokumentasi",
    subtitle: "Kategori Dokumentasi (Pelayanan / Lapangan / Sosialisasi / Kedinasan)",
    body: "Deskripsi Dokumentasi Kegiatan",
    eventDate: "Tanggal Dokumentasi",
    value: "Label Tambahan (Opsional)",
  },
  unduhan: {
    label: "Dokumen & Formulir Publik",
    title: "Nama Formulir / Dokumen",
    subtitle: "Kategori (Formulir F-1.01 / SOP / Peraturan)",
    body: "Petunjuk Pengisian dan Keterangan",
    link: "Tautan Unduhan Dokumen (File URL)",
    value: "Format & Ukuran Berkas (misal: PDF 350 KB)",
  },
  statistik: {
    label: "Statistik Kependudukan",
    title: "Nama Indikator Kependudukan",
    subtitle: "Kategori / Sumber Data Resmi",
    value: "Nilai / Angka (misal: 721.439 Jiwa)",
    body: "Keterangan Metodologi & Analisis Singkat",
  },
  faq: {
    label: "Tanya Jawab (FAQ)",
    title: "Pertanyaan Masyarakat",
    subtitle: "Kategori Layanan Terkait",
    body: "Jawaban Resmi Petugas",
  },
  kontak: {
    label: "Kontak & Kanal Pengaduan",
    title: "Nama Kanal / Media Sosial",
    subtitle: "Nomor Telepon / Username Sosmed / Alamat",
    body: "Petunjuk Penggunaan & Jam Pelayanan",
    link: "Tautan Langsung (https:// untuk Sosmed/WhatsApp/Maps)",
    value: "Kategori Kanal (Media Sosial/Pengaduan/Konsultasi)",
  },
  identitas: {
    label: "Identitas Website",
    title: "Nama Resmi Instansi (Header & Footer)",
    subtitle: "Keterangan Instansi",
    body: "Deskripsi Singkat Portal Resmi",
  },
} as const;

export const IMAGE_ENABLED_MODULES = new Set<string>([
  "banner",
  "berita",
  "galeri",
  "pimpinan",
  "kepala_dinas",
  "identitas",
]);

export function moduleUsesImage(moduleName: string): boolean {
  return IMAGE_ENABLED_MODULES.has(moduleName);
}

export type Module = keyof typeof modules;
export function isModule(x: string): x is Module {
  return Object.hasOwn(modules, x);
}

export const publicNav = [
  { label: "Beranda", href: "/" },
  {
    label: "Profil",
    href: "/profil",
    children: [
      { label: "Profil Dinas", href: "/profil" },
      { label: "Visi & Misi", href: "/profil#visi-misi" },
      { label: "Pimpinan Daerah", href: "/pimpinan" },
      { label: "Sambutan Kepala Dinas", href: "/profil#sambutan-kepala-dinas" },
      { label: "Struktur Organisasi", href: "/organisasi" },
    ],
  },
  { label: "Pelayanan", href: "/layanan" },
  {
    label: "Informasi Publik",
    href: "/berita",
    children: [
      { label: "Berita & Inovasi", href: "/berita" },
      { label: "Pengumuman Resmi", href: "/pengumuman" },
      { label: "Agenda Kegiatan", href: "/agenda" },
      { label: "Statistik Penduduk", href: "/statistik" },
      { label: "Download Center", href: "/unduhan" },
    ],
  },
  { label: "Galeri", href: "/galeri" },
  { label: "FAQ", href: "/faq" },
  { label: "Kontak", href: "/kontak" },
];

export const defaultServices = [
  "KTP Elektronik",
  "Kartu Keluarga",
  "Kartu Identitas Anak",
  "Akta Kelahiran",
  "Akta Kematian",
  "Pindah dan Datang",
  "Identitas Kependudukan Digital",
];

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

export function dateLabel(d: Date | string | null) {
  return d
    ? new Intl.DateTimeFormat("id-ID", {
        dateStyle: "long",
        timeZone: "Asia/Jakarta",
      }).format(new Date(d))
    : "";
}

export function safeLink(v: string | null | undefined) {
  if (!v) return undefined;
  if (/^\/(?!\/)[a-zA-Z0-9/_%.?=&-]*$/.test(v)) return v;
  try {
    const u = new URL(v);
    if (u.protocol === "https:" && !u.username && !u.password) return u.href;
  } catch {}
  return undefined;
}

export type StatTabKey = "penduduk" | "kk" | "kecamatan" | "kelurahan";

export function normalizeStatTab(raw?: string | null): StatTabKey {
  if (raw === "kk" || raw === "kepala-keluarga") return "kk";
  if (raw === "kecamatan") return "kecamatan";
  if (raw === "kelurahan") return "kelurahan";
  return "penduduk";
}

export function isVideoMedia(link: string | null | undefined): boolean {
  if (!link) return false;
  return /\.(mp4|webm)(\?.*)?$/i.test(link);
}
