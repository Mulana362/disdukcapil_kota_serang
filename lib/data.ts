import { connection } from "next/server";
import { prisma } from "./prisma";
import type { ScheduledBanner } from "./banner-schedule";
import { safeLink } from "./cms";
import { fetchSikondangPopulationDataset, normalizeAreaKey } from "./sikondang";
import leadershipProfiles from "./leadership-profiles.json";
import organizationProfiles from "./organization-profiles.json";

export const published = { status: "PUBLISHED" as const };

export interface FallbackContentEntry {
  id: number;
  kind: string;
  title: string;
  slug: string;
  subtitle: string | null;
  body: string | null;
  educationHistory?: string | null;
  careerHistory?: string | null;
  organizationDuties?: string | null;
  organizationScope?: string | null;
  organizationServices?: string | null;
  organizationDocuments?: string | null;
  agendaCategory?: string | null;
  agendaOrganizer?: string | null;
  agendaAudience?: string | null;
  link: string | null;
  value: string | null;
  image: string | null;
  eventDate: Date | null;
  sortOrder: number;
  showOnHomepage: boolean;
  status: "PUBLISHED";
  createdAt: Date;
  updatedAt: Date;
}

export interface FallbackService {
  id: number;
  name: string;
  slug: string;
  description: string;
  procedure: string | null;
  duration: string | null;
  cost: string | null;
  icon: string | null;
  image: string | null;
  status: "PUBLISHED";
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  requirements: {
    id: number;
    serviceId: number;
    description: string;
    isRequired: boolean;
    sortOrder: number;
  }[];
}

export interface FallbackArticle {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  image: string | null;
  status: "PUBLISHED";
  views: number;
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  authorId: number;
  categoryId: number | null;
  category: { id: number; name: string; slug: string } | null;
}

// Fallback Services — formal institutional language, zero promotional slogans
const defaultServicesList: FallbackService[] = [
  {
    id: 1,
    name: "KTP Elektronik (KTP-el)",
    slug: "ktp-elektronik",
    description:
      "Penerbitan baru bagi penduduk berusia 17 tahun atau sudah kawin, penggantian fisik karena rusak atau hilang, serta pemutakhiran elemen data kependudukan.",
    procedure:
      "1. Mengambil nomor antrean pelayanan di loket pendaftaran.\n2. Menyerahkan kelengkapan berkas persyaratan kepada petugas.\n3. Verifikasi dan validasi data oleh petugas pelayanan.\n4. Perekaman data biometrik (foto, sidik jari, dan iris mata) bagi pemohon baru.\n5. Pencetakan fisik KTP-el dan penyerahan dokumen kepada pemohon.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "IdCard",
    image: null,
    status: "PUBLISHED",
    sortOrder: 1,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    requirements: [
      { id: 101, serviceId: 1, description: "Fotokopi Kartu Keluarga (KK) yang masih berlaku", isRequired: true, sortOrder: 1 },
      { id: 102, serviceId: 1, description: "Berusia genap 17 tahun atau telah/pernah kawin", isRequired: true, sortOrder: 2 },
      { id: 103, serviceId: 1, description: "Surat Keterangan Kehilangan dari Kepolisian (khusus penggantian KTP-el hilang)", isRequired: false, sortOrder: 3 },
      { id: 104, serviceId: 1, description: "Membawa fisik KTP-el lama (khusus penggantian KTP-el rusak atau ubah data)", isRequired: false, sortOrder: 4 },
    ],
  },
  {
    id: 2,
    name: "Kartu Keluarga (KK)",
    slug: "kartu-keluarga",
    description:
      "Penerbitan Kartu Keluarga baru, penambahan atau pengurangan anggota keluarga, perubahan elemen data, serta pembaruan alamat domisili.",
    procedure:
      "1. Pemohon mengajukan permohonan pada loket pendaftaran penduduk.\n2. Pemeriksaan dan verifikasi kelengkapan berkas persyaratan.\n3. Pemutakhiran data keluarga dalam Sistem Informasi Administrasi Kependudukan (SIAK).\n4. Pengesahan dan pencetakan Kartu Keluarga dengan Tanda Tangan Elektronik (TTE).",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "Users",
    image: null,
    status: "PUBLISHED",
    sortOrder: 2,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    requirements: [
      { id: 105, serviceId: 2, description: "Kartu Keluarga asli sebelumnya", isRequired: true, sortOrder: 1 },
      { id: 106, serviceId: 2, description: "Buku Nikah atau Kutipan Akta Perkawinan (bagi peristiwa perkawinan)", isRequired: false, sortOrder: 2 },
      { id: 107, serviceId: 2, description: "Surat Keterangan Kelahiran dari fasilitas kesehatan (jika penambahan anak)", isRequired: false, sortOrder: 3 },
      { id: 108, serviceId: 2, description: "Surat Kematian dari instansi berwenang (jika pengurangan anggota keluarga)", isRequired: false, sortOrder: 4 },
      { id: 109, serviceId: 2, description: "Formulir pendaftaran peristiwa kependudukan yang telah diisi", isRequired: true, sortOrder: 5 },
    ],
  },
  {
    id: 3,
    name: "Kartu Identitas Anak (KIA)",
    slug: "kartu-identitas-anak",
    description:
      "Penerbitan identitas kependudukan resmi bagi penduduk anak berusia 0 sampai dengan kurang dari 17 tahun dan belum kawin.",
    procedure:
      "1. Orang tua atau wali menyerahkan berkas persyaratan pada loket pelayanan.\n2. Verifikasi biodata anak pada pangkalan data kependudukan.\n3. Penerbitan dan pencetakan fisik Kartu Identitas Anak.\n4. Penyerahan dokumen kepada orang tua atau wali pemohon.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "Baby",
    image: null,
    status: "PUBLISHED",
    sortOrder: 3,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    requirements: [
      { id: 110, serviceId: 3, description: "Fotokopi Kutipan Akta Kelahiran anak", isRequired: true, sortOrder: 1 },
      { id: 111, serviceId: 3, description: "Fotokopi Kartu Keluarga orang tua atau wali", isRequired: true, sortOrder: 2 },
      { id: 112, serviceId: 3, description: "Fotokopi KTP-el kedua orang tua atau wali", isRequired: true, sortOrder: 3 },
      { id: 113, serviceId: 3, description: "Pasfoto anak berwarna ukuran 2x3 (khusus anak usia 5 hingga 16 tahun)", isRequired: false, sortOrder: 4 },
    ],
  },
  {
    id: 4,
    name: "Akta Kelahiran",
    slug: "akta-kelahiran",
    description:
      "Pencatatan peristiwa kelahiran dan penerbitan Kutipan Akta Kelahiran sebagai dokumen autentik identitas hukum anak.",
    procedure:
      "1. Penyerahan berkas persyaratan pada loket pencatatan sipil.\n2. Verifikasi dan validasi dokumen oleh pejabat pencatatan sipil.\n3. Pencatatan pada register akta kelahiran dan pengesahan TTE.\n4. Pencetakan serta penyerahan Kutipan Akta Kelahiran.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "FileText",
    image: null,
    status: "PUBLISHED",
    sortOrder: 4,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    requirements: [
      { id: 114, serviceId: 4, description: "Surat Keterangan Kelahiran dari dokter, bidan, atau fasilitas kesehatan", isRequired: true, sortOrder: 1 },
      { id: 115, serviceId: 4, description: "Buku Nikah atau Kutipan Akta Perkawinan orang tua", isRequired: true, sortOrder: 2 },
      { id: 116, serviceId: 4, description: "Kartu Keluarga dan KTP-el kedua orang tua", isRequired: true, sortOrder: 3 },
      { id: 117, serviceId: 4, description: "Fotokopi KTP-el 2 (dua) orang saksi peristiwa kelahiran", isRequired: true, sortOrder: 4 },
      { id: 118, serviceId: 4, description: "Formulir pelaporan pencatatan sipil (F-2.01)", isRequired: true, sortOrder: 5 },
    ],
  },
  {
    id: 5,
    name: "Akta Kematian",
    slug: "akta-kematian",
    description:
      "Pencatatan peristiwa kematian penduduk untuk pemutakhiran data kependudukan serta keperluan administrasi hukum ahli waris.",
    procedure:
      "1. Pelaporan peristiwa kematian oleh keluarga atau ahli waris di loket pencatatan sipil.\n2. Pemeriksaan dan verifikasi kelengkapan berkas.\n3. Pencatatan pada register akta kematian dan pengesahan secara elektronik.\n4. Penerbitan Kutipan Akta Kematian dan pemutakhiran Kartu Keluarga.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "FileText",
    image: null,
    status: "PUBLISHED",
    sortOrder: 5,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    requirements: [
      { id: 119, serviceId: 5, description: "Surat Kematian dari fasilitas kesehatan atau pejabat berwenang", isRequired: true, sortOrder: 1 },
      { id: 120, serviceId: 5, description: "KTP-el dan Kartu Keluarga almarhum atau almarhumah", isRequired: true, sortOrder: 2 },
      { id: 121, serviceId: 5, description: "Fotokopi KTP-el pelapor (keluarga atau ahli waris)", isRequired: true, sortOrder: 3 },
      { id: 122, serviceId: 5, description: "Fotokopi KTP-el 2 (dua) orang saksi", isRequired: true, sortOrder: 4 },
    ],
  },
  {
    id: 6,
    name: "Pindah dan Datang (SKPWNI)",
    slug: "pindah-datang-penduduk",
    description:
      "Penerbitan Surat Keterangan Pindah Warga Negara Indonesia (SKPWNI) dan pendaftaran kedatangan penduduk antarwilayah.",
    procedure:
      "1. Pemohon mengajukan permohonan perpindahan domisili dengan membawa dokumen asli.\n2. Verifikasi data kependudukan pada sistem SIAK.\n3. Penerbitan SKPWNI yang telah disahkan dengan Tanda Tangan Elektronik.\n4. Penyerahan dokumen kepada pemohon untuk pendaftaran di daerah tujuan.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "MapPin",
    image: null,
    status: "PUBLISHED",
    sortOrder: 6,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    requirements: [
      { id: 123, serviceId: 6, description: "Kartu Keluarga asli pemohon", isRequired: true, sortOrder: 1 },
      { id: 124, serviceId: 6, description: "KTP-el pemohon dan anggota keluarga yang turut berpindah", isRequired: true, sortOrder: 2 },
      { id: 125, serviceId: 6, description: "Formulir permohonan pindah kependudukan", isRequired: true, sortOrder: 3 },
    ],
  },
  {
    id: 7,
    name: "Identitas Kependudukan Digital (IKD)",
    slug: "identitas-kependudukan-digital",
    description:
      "Pelayanan aktivasi Identitas Kependudukan Digital pada perangkat ponsel pintar sesuai ketentuan Kementerian Dalam Negeri.",
    procedure:
      "1. Mengunduh aplikasi resmi Identitas Kependudukan Digital melalui toko aplikasi resmi.\n2. Mengisi NIK, alamat pos elektronik aktif, dan nomor telepon seluler pribadi.\n3. Melakukan verifikasi pengenalan wajah melalui aplikasi.\n4. Memindai kode verifikasi (QR Code) secara langsung di hadapan petugas Disdukcapil.\n5. Menyelesaikan aktivasi PIN melalui tautan konfirmasi pada pos elektronik.",
    duration: "Layanan aktivasi langsung",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "Smartphone",
    image: null,
    status: "PUBLISHED",
    sortOrder: 7,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    requirements: [
      { id: 126, serviceId: 7, description: "Telah memiliki KTP-el atau telah menyelesaikan perekaman data biometrik", isRequired: true, sortOrder: 1 },
      { id: 127, serviceId: 7, description: "Memiliki perangkat ponsel pintar yang terhubung dengan jaringan internet", isRequired: true, sortOrder: 2 },
      { id: 128, serviceId: 7, description: "Memiliki alamat pos elektronik aktif dan nomor telepon pribadi", isRequired: true, sortOrder: 3 },
      { id: 129, serviceId: 7, description: "Hadir secara langsung pada loket pelayanan untuk pemindaian kode verifikasi", isRequired: true, sortOrder: 4 },
    ],
  },
  {
    id: 8,
    name: "Layanan Administrasi Lainnya",
    slug: "akta-perkawinan",
    description:
      "Pencatatan peristiwa perkawinan non-Islam, perceraian, pengakuan serta pengesahan anak, dan layanan dokumen kependudukan lainnya.",
    procedure:
      "1. Pemohon menyerahkan kelengkapan berkas sesuai jenis peristiwa penting.\n2. Verifikasi keabsahan dokumen pendukung oleh petugas pencatatan sipil.\n3. Pencatatan dalam register kependudukan dan pencatatan sipil.\n4. Penerbitan kutipan akta dan pemutakhiran data pada Kartu Keluarga.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "FileText",
    image: null,
    status: "PUBLISHED",
    sortOrder: 8,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    deletedAt: null,
    requirements: [
      { id: 130, serviceId: 8, description: "Surat keterangan peristiwa penting dari lembaga atau pemuka agama yang sah", isRequired: true, sortOrder: 1 },
      { id: 131, serviceId: 8, description: "KTP-el dan Kartu Keluarga pemohon", isRequired: true, sortOrder: 2 },
      { id: 132, serviceId: 8, description: "Kutipan Akta Kelahiran pemohon", isRequired: true, sortOrder: 3 },
      { id: 133, serviceId: 8, description: "Fotokopi KTP-el 2 (dua) orang saksi", isRequired: true, sortOrder: 4 },
    ],
  },
];

// Fallback Content Entries — neutral, formal, verified framing, zero image dependencies
const defaultEntriesMap: Record<string, FallbackContentEntry[]> = {
  banner: [
    {
      id: 201,
      kind: "banner",
      title: "Informasi Administrasi Kependudukan Kota Serang",
      slug: "informasi-adminduk-kota-serang",
      subtitle: "DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL KOTA SERANG",
      body: "Temukan informasi mengenai profil dinas, jenis pelayanan, persyaratan dokumen, prosedur administrasi kependudukan, serta informasi publik Disdukcapil Kota Serang.",
      link: "/layanan",
      value: null,
      image: null,
      eventDate: null,
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
  profil: [
    {
      id: 301,
      kind: "profil",
      title: "Sejarah & Profil Dinas",
      slug: "profil-dinas",
      subtitle: "Identitas Kelembagaan",
      body: "Dinas Kependudukan dan Pencatatan Sipil Kota Serang merupakan unsur pelaksana urusan pemerintahan daerah di bidang administrasi kependudukan dan pencatatan sipil yang berkedudukan di bawah dan bertanggung jawab kepada Wali Kota Serang melalui Sekretaris Daerah.\n\nDisdukcapil Kota Serang menyelenggarakan pelayanan pendaftaran penduduk, pencatatan sipil, pengelolaan informasi administrasi kependudukan, serta pemanfaatan data kependudukan sesuai dengan ketentuan peraturan perundang-undangan.",
      link: "/layanan",
      value: "Profil Instansi",
      image: null,
      eventDate: null,
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 302,
      kind: "profil",
      title: "Visi dan Misi",
      slug: "visi-misi",
      subtitle: "Arah Kebijakan Pelayanan",
      body: "Arah penyelenggaraan administrasi kependudukan Disdukcapil Kota Serang berpedoman pada Rencana Pembangunan Jangka Menengah Daerah (RPJMD) Pemerintah Kota Serang serta standar pelayanan publik nasional.\n\nFokus utama pelaksanaan tugas meliputi:\n1. Penyelenggaraan pendaftaran penduduk dan pencatatan sipil secara tertib dan akuntabel.\n2. Pengelolaan sistem informasi administrasi kependudukan (SIAK) secara terintegrasi.\n3. Peningkatan cakupan kepemilikan dokumen kependudukan bagi seluruh penduduk Kota Serang.\n4. Penyediaan data kependudukan yang akurat untuk mendukung perencanaan pembangunan daerah.",
      link: null,
      value: "Kebijakan Dinas",
      image: null,
      eventDate: null,
      sortOrder: 2,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 303,
      kind: "profil",
      title: "Tugas Pokok dan Fungsi",
      slug: "tugas-pokok-dan-fungsi",
      subtitle: "Urusan Pemerintahan Daerah",
      body: "Dinas Kependudukan dan Pencatatan Sipil Kota Serang mempunyai tugas membantu Wali Kota melaksanakan urusan pemerintahan di bidang administrasi kependudukan dan pencatatan sipil yang menjadi kewenangan daerah.\n\nDalam melaksanakan tugas tersebut, Disdukcapil Kota Serang menyelenggarakan fungsi:\n• Perumusan kebijakan teknis di bidang pendaftaran penduduk, pencatatan sipil, pengelolaan informasi, dan pemanfaatan data kependudukan.\n• Pelaksanaan pelayanan pendaftaran penduduk dan penerbitan dokumen kependudukan.\n• Pelaksanaan pencatatan peristiwa penting kependudukan.\n• Pengelolaan basis data serta sistem informasi administrasi kependudukan.\n• Pembinaan, pengawasan, pemantauan, dan evaluasi penyelenggaraan administrasi kependudukan.",
      link: null,
      value: "Tugas & Fungsi",
      image: null,
      eventDate: null,
      sortOrder: 3,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 304,
      kind: "profil",
      title: "Maklumat Pelayanan",
      slug: "maklumat-pelayanan",
      subtitle: "Standar Pelayanan Publik",
      body: "Jajaran pimpinan dan aparatur Dinas Kependudukan dan Pencatatan Sipil Kota Serang menyelenggarakan pelayanan administrasi kependudukan sesuai dengan standar pelayanan publik yang telah ditetapkan serta menjunjung kepastian persyaratan, prosedur, waktu penyelesaian, dan akuntabilitas sesuai ketentuan perundang-undangan.",
      link: null,
      value: "Standar Pelayanan",
      image: null,
      eventDate: null,
      sortOrder: 4,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
  pimpinan: leadershipProfiles.map((profile, index) => ({
    ...profile,
    id: 401 + index,
    kind: "pimpinan",
    eventDate: null,
    sortOrder: index + 1,
    showOnHomepage: true,
    status: "PUBLISHED",
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
  })),
  kepala_dinas: [
    {
      id: 451,
      kind: "kepala_dinas",
      title: "Karsono, S.Sos., M.Si.",
      slug: "kepala-dinas-disdukcapil",
      subtitle: "Kepala Dinas Kependudukan dan Pencatatan Sipil Kota Serang",
      body: "Karsono, S.Sos., M.Si. menjabat sebagai Kepala Dinas Kependudukan dan Pencatatan Sipil (Disdukcapil) Kota Serang sejak September 2025. Sebagai pejabat pimpinan tinggi pratama di lingkungan Pemerintah Kota Serang, beliau memimpin penyelenggaraan pelayanan pendaftaran penduduk, pencatatan sipil, pengelolaan Sistem Informasi Administrasi Kependudukan (SIAK), serta penguatan inovasi layanan administrasi kependudukan bagi masyarakat Kota Serang.",
      educationHistory: null,
      careerHistory:
        "Kepala Dinas Kependudukan dan Pencatatan Sipil Kota Serang (2025–Sekarang)\nKepala BKPSDM Kota Serang\nCamat Walantaka, Kota Serang\nSekretaris KPU Kota Serang\nKepala Bidang Perbendaharaan BPKAD Kota Serang\nKepala Bidang Perizinan Non Usaha DPMPTSP Kota Serang",
      link: null,
      value: "2025–Sekarang",
      image: null,
      eventDate: null,
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
  organisasi: organizationProfiles.map((profile, index) => ({
    ...profile,
    id: 501 + index,
    kind: "organisasi",
    link: null,
    image: null,
    eventDate: null,
    sortOrder: index + 1,
    showOnHomepage: true,
    status: "PUBLISHED",
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
  })),
  pengumuman: [
    {
      id: 601,
      kind: "pengumuman",
      title: "Informasi Ketentuan dan Tata Cara Pengajuan Dokumen Kependudukan",
      slug: "ketentuan-pengajuan-dokumen-kependudukan",
      subtitle: "Informasi Pelayanan",
      body: "Pemohon layanan administrasi kependudukan diimbau mempersiapkan dokumen persyaratan lengkap sebelum mengunjungi loket pelayanan. Rincian persyaratan untuk setiap jenis dokumen dapat diakses melalui menu Pelayanan pada portal ini.",
      link: "/layanan",
      value: "Pemberitahuan",
      image: null,
      eventDate: new Date("2026-02-01"),
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-02-01"),
      updatedAt: new Date("2026-02-01"),
    },
    {
      id: 602,
      kind: "pengumuman",
      title: "Informasi Aktivasi Identitas Kependudukan Digital (IKD)",
      slug: "informasi-aktivasi-ikd",
      subtitle: "Layanan Digital",
      body: "Penduduk yang telah memiliki KTP-el dapat melakukan aktivasi Identitas Kependudukan Digital melalui aplikasi resmi Kementerian Dalam Negeri dengan verifikasi langsung pada loket pelayanan Disdukcapil Kota Serang.",
      link: "/layanan/identitas-kependudukan-digital",
      value: "Informasi Resmi",
      image: null,
      eventDate: new Date("2026-01-15"),
      sortOrder: 2,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-15"),
      updatedAt: new Date("2026-01-15"),
    },
  ],
  galeri: [
    {
      id: 801,
      kind: "galeri",
      title: "Pelayanan Loket Administrasi Kependudukan",
      slug: "pelayanan-loket-administrasi",
      subtitle: "Pelayanan Tatap Muka",
      body: "Dokumentasi penyelenggaraan pelayanan pendaftaran penduduk dan pencatatan sipil secara terpadu pada ruang pelayanan utama Disdukcapil Kota Serang.",
      link: null,
      value: "Foto Dokumentasi",
      image: "/images/banner-loket-disdukcapil.jpg",
      eventDate: new Date("2026-01-20"),
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-20"),
      updatedAt: new Date("2026-01-20"),
    },
    {
      id: 802,
      kind: "galeri",
      title: "Fasilitas dan Gedung Pelayanan Pemerintahan Kota Serang",
      slug: "pelayanan-perekaman-wilayah",
      subtitle: "Pelayanan Lapangan",
      body: "Dokumentasi sarana penyelenggaraan administrasi kependudukan dan koordinasi pelayanan wilayah pada lingkungan Pemerintah Kota Serang.",
      link: null,
      value: "Foto Dokumentasi",
      image: "/images/banner-gedung-serang.jpg",
      eventDate: new Date("2026-02-05"),
      sortOrder: 2,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-02-05"),
      updatedAt: new Date("2026-02-05"),
    },
    {
      id: 803,
      kind: "galeri",
      title: "Koordinasi Pimpinan dan Sosialisasi Dokumen Kependudukan",
      slug: "koordinasi-sosialisasi-adminduk",
      subtitle: "Kegiatan Kedinasan",
      body: "Dokumentasi sinergi pimpinan daerah dan sosialisasi tertib administrasi kependudukan bagi masyarakat Kota Serang.",
      link: null,
      value: "Foto Dokumentasi",
      image: "/images/banner-pimpinan-serang.jpg",
      eventDate: new Date("2026-02-12"),
      sortOrder: 3,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-02-12"),
      updatedAt: new Date("2026-02-12"),
    },
  ],
  unduhan: [
    {
      id: 901,
      kind: "unduhan",
      title: "Formulir F-1.01 Biodata Keluarga",
      slug: "formulir-f101-biodata-keluarga",
      subtitle: "Formulir Pendaftaran Penduduk",
      body: "Formulir pendaftaran dan pemutakhiran biodata keluarga sesuai ketentuan administrasi kependudukan.",
      link: "/formulir-resmi/f-101.pdf",
      value: "PDF • 216 KB",
      image: null,
      eventDate: null,
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 902,
      kind: "unduhan",
      title: "Formulir F-1.02 Pendaftaran Peristiwa Kependudukan",
      slug: "formulir-f102-peristiwa-kependudukan",
      subtitle: "Formulir Pendaftaran Penduduk",
      body: "Formulir permohonan layanan dokumen pendaftaran penduduk seperti KTP-el, Kartu Keluarga, dan KIA.",
      link: "/formulir-resmi/f-102.pdf",
      value: "PDF • 212 KB",
      image: null,
      eventDate: null,
      sortOrder: 2,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 903,
      kind: "unduhan",
      title: "Paket Formulir F-2.01A–F Pencatatan Sipil",
      slug: "formulir-f201-pencatatan-sipil",
      subtitle: "Formulir Pencatatan Sipil",
      body: "Formulir pelaporan pencatatan peristiwa penting seperti kelahiran, kematian, dan perkawinan.",
      link: "/formulir-resmi/f-201a-f.pdf",
      value: "PDF • 271 KB",
      image: null,
      eventDate: null,
      sortOrder: 3,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 904,
      kind: "unduhan",
      title: "Standar Operasional Prosedur (SOP) Pelayanan Disdukcapil",
      slug: "sop-pelayanan-disdukcapil",
      subtitle: "Pedoman Teknis Pelayanan",
      body: "Dokumen standar operasional prosedur alur pelayanan administrasi kependudukan dan pencatatan sipil.",
      link: "/formulir-resmi/sop-pelayanan.pdf",
      value: "PDF • 264 KB",
      image: null,
      eventDate: null,
      sortOrder: 4,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
  statistik: [
    {
      id: 1001,
      kind: "statistik",
      title: "Layanan Pendaftaran Penduduk",
      slug: "layanan-pendaftaran-penduduk",
      subtitle: "Cakupan Layanan",
      body: "Meliputi penerbitan KTP Elektronik, Kartu Keluarga, Kartu Identitas Anak, serta Surat Keterangan Pindah WNI.",
      link: null,
      value: "4 Jenis",
      image: null,
      eventDate: null,
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1002,
      kind: "statistik",
      title: "Layanan Pencatatan Sipil",
      slug: "layanan-pencatatan-sipil",
      subtitle: "Peristiwa Penting",
      body: "Meliputi penerbitan Kutipan Akta Kelahiran, Akta Kematian, Akta Perkawinan, dan pencatatan sipil lainnya.",
      link: null,
      value: "Terpadu",
      image: null,
      eventDate: null,
      sortOrder: 2,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1003,
      kind: "statistik",
      title: "Wilayah Administrasi",
      slug: "wilayah-administrasi-kota-serang",
      subtitle: "Kota Serang, Banten",
      body: "Melayani seluruh penduduk di 6 kecamatan dan 67 kelurahan pada wilayah administratif Kota Serang.",
      link: null,
      value: "6 Kec.",
      image: null,
      eventDate: null,
      sortOrder: 3,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1004,
      kind: "statistik",
      title: "Sistem Informasi Terpusat",
      slug: "sistem-informasi-siak",
      subtitle: "Infrastruktur Data",
      body: "Pengelolaan administrasi kependudukan terintegrasi melalui Sistem Informasi Administrasi Kependudukan (SIAK) Terpusat.",
      link: null,
      value: "SIAK",
      image: null,
      eventDate: null,
      sortOrder: 4,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
  faq: [
    {
      id: 1101,
      kind: "faq",
      title: "Bagaimana prosedur permohonan penggantian KTP-el yang rusak atau hilang?",
      slug: "prosedur-ktp-el-rusak-hilang",
      subtitle: "KTP Elektronik",
      body: "Pemohon melampirkan fotokopi Kartu Keluarga dan surat keterangan kehilangan dari kepolisian (jika hilang) atau membawa fisik KTP-el lama (jika rusak). Permohonan diajukan melalui loket pelayanan Disdukcapil tanpa perlu melakukan perekaman biometrik ulang.",
      link: null,
      value: null,
      image: null,
      eventDate: null,
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1102,
      kind: "faq",
      title: "Apa saja tahapan aktivasi Identitas Kependudukan Digital (IKD)?",
      slug: "langkah-aktivasi-ikd",
      subtitle: "Layanan Digital",
      body: "1. Mengunduh aplikasi resmi Identitas Kependudukan Digital melalui toko aplikasi resmi.\n2. Mengisi NIK, pos elektronik aktif, dan nomor ponsel pribadi.\n3. Melakukan verifikasi pengenalan wajah melalui aplikasi.\n4. Datang ke loket pelayanan Disdukcapil untuk pemindaian kode verifikasi (QR Code).\n5. Mengaktifkan PIN melalui tautan verifikasi yang dikirimkan ke pos elektronik.",
      link: null,
      value: null,
      image: null,
      eventDate: null,
      sortOrder: 2,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1103,
      kind: "faq",
      title: "Bagaimana ketentuan pendaftaran peristiwa perpindahan domisili?",
      slug: "ketentuan-pindah-domisili",
      subtitle: "Pindah Datang",
      body: "Pemohon membawa Kartu Keluarga asli serta mengisi formulir permohonan kepindahan pada loket pelayanan. Disdukcapil menerbitkan Surat Keterangan Pindah WNI (SKPWNI) sebagai dasar pendaftaran kependudukan di daerah tujuan.",
      link: null,
      value: null,
      image: null,
      eventDate: null,
      sortOrder: 3,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1104,
      kind: "faq",
      title: "Di mana masyarakat dapat memperoleh formulir permohonan dokumen kependudukan?",
      slug: "formulir-permohonan-dokumen",
      subtitle: "Formulir Publik",
      body: "Formulir permohonan resmi seperti F-1.01, F-1.02, dan F-2.01 tersedia melalui menu Dokumen & Formulir (Unduhan) pada portal ini atau dapat diperoleh langsung di loket informasi Kantor Disdukcapil Kota Serang.",
      link: null,
      value: null,
      image: null,
      eventDate: null,
      sortOrder: 4,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
  kontak: [
    {
      id: 1201,
      kind: "kontak",
      title: "Kantor Disdukcapil Kota Serang",
      slug: "kantor-disdukcapil",
      subtitle: "Pemerintah Kota Serang, Provinsi Banten",
      body: "Pelayanan tatap muka administrasi kependudukan dan pencatatan sipil diselenggarakan setiap hari Senin – Jumat pukul 08:00 – 16:00 WIB.",
      link: null,
      value: "Senin – Jumat (08:00 – 16:00)",
      image: null,
      eventDate: null,
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1202,
      kind: "kontak",
      title: "Layanan Informasi & Konsultasi",
      slug: "layanan-informasi",
      subtitle: "Loket Informasi & Pengaduan Resmi",
      body: "Kanal resmi konsultasi persyaratan dokumen dan penyampaian pengaduan pelayanan administrasi kependudukan pada hari Senin – Jumat pukul 08:00 – 16:00 WIB.",
      link: null,
      value: "08:00 – 16:00 WIB",
      image: null,
      eventDate: null,
      sortOrder: 2,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1203,
      kind: "kontak",
      title: "Facebook Resmi",
      slug: "facebook-disdukcapil",
      subtitle: "Disdukcapil Kota Serang",
      body: "Kanal Facebook resmi publikasi kegiatan dan layanan administrasi kependudukan Kota Serang.",
      link: "https://www.facebook.com/disdukcapilkotaserang",
      value: "Media Sosial",
      image: null,
      eventDate: null,
      sortOrder: 3,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1204,
      kind: "kontak",
      title: "Instagram Resmi",
      slug: "instagram-disdukcapil",
      subtitle: "@disdukcapilkotaserang",
      body: "Kanal Instagram resmi pengumuman, infografis persyaratan, dan edukasi layanan adminduk.",
      link: "https://www.instagram.com/disdukcapilkotaserang",
      value: "Media Sosial",
      image: null,
      eventDate: null,
      sortOrder: 4,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1205,
      kind: "kontak",
      title: "TikTok Resmi",
      slug: "tiktok-disdukcapil",
      subtitle: "@disdukcapilkotaserang",
      body: "Kanal TikTok resmi video singkat panduan dan sosialisasi administrasi kependudukan.",
      link: "https://www.tiktok.com/@disdukcapilkotaserang",
      value: "Media Sosial",
      image: null,
      eventDate: null,
      sortOrder: 5,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1206,
      kind: "kontak",
      title: "X (Twitter) Resmi",
      slug: "x-twitter-disdukcapil",
      subtitle: "@dukcapilserang",
      body: "Kanal X (Twitter) resmi pembaruan informasi pelayanan publik Disdukcapil Kota Serang.",
      link: "https://x.com/dukcapilserang",
      value: "Media Sosial",
      image: null,
      eventDate: null,
      sortOrder: 6,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
    {
      id: 1207,
      kind: "kontak",
      title: "YouTube Resmi",
      slug: "youtube-disdukcapil",
      subtitle: "Disdukcapil Kota Serang",
      body: "Kanal YouTube resmi dokumentasi kegiatan dan sosialisasi pelayanan kependudukan.",
      link: "https://www.youtube.com/@disdukcapilkotaserang",
      value: "Media Sosial",
      image: null,
      eventDate: null,
      sortOrder: 7,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
  identitas: [
    {
      id: 1301,
      kind: "identitas",
      title: "Disdukcapil Kota Serang",
      slug: "identitas-instansi",
      subtitle: "Dinas Kependudukan dan Pencatatan Sipil Pemerintah Kota Serang",
      body: "Portal informasi resmi Dinas Kependudukan dan Pencatatan Sipil Pemerintah Kota Serang, Provinsi Banten.",
      link: "/",
      value: null,
      image: null,
      eventDate: null,
      sortOrder: 1,
      showOnHomepage: true,
      status: "PUBLISHED",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    },
  ],
};

// Fallback Articles — neutral institutional notices (no fabricated claims)
const defaultArticlesList: FallbackArticle[] = [
  {
    id: 1401,
    title: "Penyelenggaraan Pelayanan Administrasi Kependudukan Terpadu di Kota Serang",
    slug: "penyelenggaraan-pelayanan-adminduk-terpadu",
    excerpt:
      "Informasi umum mengenai penyelenggaraan pendaftaran penduduk dan pencatatan sipil pada Dinas Kependudukan dan Pencatatan Sipil Kota Serang.",
    content:
      "Dinas Kependudukan dan Pencatatan Sipil Kota Serang menyelenggarakan pelayanan pendaftaran penduduk dan pencatatan sipil bagi masyarakat Kota Serang.\n\nMelalui portal informasi ini, masyarakat dapat memeriksa rincian persyaratan dokumen, tahapan prosedur pengurusan, serta formulir resmi yang diperlukan sebelum mengajukan permohonan pada loket pelayanan.\n\nPembaruan berita resmi dan publikasi kegiatan dinas dikelola secara berkala melalui sistem manajemen konten instansi.",
    image: null,
    status: "PUBLISHED",
    views: 0,
    publishedAt: new Date("2026-02-18"),
    createdAt: new Date("2026-02-18"),
    updatedAt: new Date("2026-02-18"),
    deletedAt: null,
    authorId: 1,
    categoryId: 1,
    category: { id: 1, name: "Pelayanan", slug: "pelayanan" },
  },
  {
    id: 1402,
    title: "Panduan Umum Pemanfaatan Identitas Kependudukan Digital (IKD)",
    slug: "panduan-umum-pemanfaatan-ikd",
    excerpt:
      "Penjelasan ketentuan dan langkah aktivasi aplikasi Identitas Kependudukan Digital bagi penduduk yang telah memiliki KTP-el.",
    content:
      "Identitas Kependudukan Digital (IKD) merupakan informasi elektronik yang digunakan untuk merepresentasikan dokumen kependudukan dan data balikan dalam aplikasi digital melalui ponsel pintar.\n\nProses aktivasi dilakukan secara bertahap dimulai dari pengunduhan aplikasi resmi Kementerian Dalam Negeri, pengisian biodata dan verifikasi wajah, hingga pemindaian kode verifikasi langsung bersama petugas loket pelayanan Disdukcapil.",
    image: null,
    status: "PUBLISHED",
    views: 0,
    publishedAt: new Date("2026-02-10"),
    createdAt: new Date("2026-02-10"),
    updatedAt: new Date("2026-02-10"),
    deletedAt: null,
    authorId: 1,
    categoryId: 2,
    category: { id: 2, name: "Informasi Publik", slug: "informasi-publik" },
  },
  {
    id: 1403,
    title: "Ketertiban Pelaporan Peristiwa Penting Pencatatan Sipil",
    slug: "ketertiban-pelaporan-pencatatan-sipil",
    excerpt:
      "Pentingnya pencatatan kelahiran, kematian, dan perubahan status kependudukan guna menjaga keakuratan data penduduk Kota Serang.",
    content:
      "Pelaporan peristiwa penting kependudukan seperti kelahiran dan kematian merupakan bagian dari ketertiban administrasi kependudukan yang menjamin kepastian hukum bagi setiap warga negara.\n\nMasyarakat dapat memeriksa daftar persyaratan berkas pencatatan sipil serta mengunduh formulir F-2.01 secara langsung melalui menu Pelayanan dan Dokumen Publik pada portal Disdukcapil Kota Serang.",
    image: null,
    status: "PUBLISHED",
    views: 0,
    publishedAt: new Date("2026-01-28"),
    createdAt: new Date("2026-01-28"),
    updatedAt: new Date("2026-01-28"),
    deletedAt: null,
    authorId: 1,
    categoryId: 1,
    category: { id: 1, name: "Pencatatan Sipil", slug: "pencatatan-sipil" },
  },
];

// ============================================================================
// ULTRA-FAST CACHED DATA LAYER WITH 350ms CIRCUIT BREAKER (ZERO SLOW TAB LOADS)
// ============================================================================
interface DataCacheStore {
  entriesByKind?: Record<string, FallbackContentEntry[]>;
  entriesAt?: number;
  servicesList?: FallbackService[];
  servicesAt?: number;
  articlesList?: FallbackArticle[];
  articlesAt?: number;
  districtsList?: DistrictStatItem[];
  districtsAt?: number;
  dbOfflineUntil?: number;
}

const gCache = globalThis as typeof globalThis & { __dukcapilCache?: DataCacheStore };
if (!gCache.__dukcapilCache) gCache.__dukcapilCache = {};
const cache = gCache.__dukcapilCache;

const CACHE_TTL_MS = 20_000;
const OFFLINE_COOLDOWN_MS = 5_000;
const DB_TIMEOUT_MS = 2_000;

export function invalidateDataCache() {
  cache.entriesByKind = undefined;
  cache.entriesAt = 0;
  cache.servicesList = undefined;
  cache.servicesAt = 0;
  cache.articlesList = undefined;
  cache.articlesAt = 0;
  cache.districtsList = undefined;
  cache.districtsAt = 0;
  cache.dbOfflineUntil = 0;
}

async function withFastDb<T>(fn: () => Promise<T>): Promise<T | null> {
  const now = Date.now();
  if (cache.dbOfflineUntil && now < cache.dbOfflineUntil) {
    return null;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race<T | "__TIMEOUT__">([
      fn(),
      new Promise<"__TIMEOUT__">((resolve) => {
        timer = setTimeout(() => resolve("__TIMEOUT__"), DB_TIMEOUT_MS);
      }),
    ]);
    if (result === "__TIMEOUT__") {
      cache.dbOfflineUntil = Date.now() + OFFLINE_COOLDOWN_MS;
      return null;
    }
    return result;
  } catch {
    cache.dbOfflineUntil = Date.now() + OFFLINE_COOLDOWN_MS;
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function scheduledHomepageBanners() {
  await connection();
  const now = new Date();
  const visible = {
    kind: "banner",
    ...published,
    showOnHomepage: true,
    image: { not: null },
    bannerEndsAt: { gt: now },
  };
  const result = await withFastDb(() => Promise.all([
    prisma.contentEntry.findMany({
      where: { ...visible, bannerStartsAt: { lte: now } },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: {
        id: true,
        title: true,
        image: true,
        bannerStartsAt: true,
        bannerEndsAt: true,
      },
    }),
    prisma.contentEntry.findFirst({
      where: { ...visible, bannerStartsAt: { gt: now } },
      orderBy: { bannerStartsAt: "asc" },
      select: { bannerStartsAt: true },
    }),
  ]));

  const [rows, upcoming] = result ?? [];
  const slides = (rows ?? []).flatMap<ScheduledBanner>((row) => {
    const image = safeLink(row.image);
    if (!image || !row.bannerStartsAt || !row.bannerEndsAt || row.bannerStartsAt >= row.bannerEndsAt) {
      return [];
    }

    return [{
      id: row.id,
      title: row.title,
      image,
      endsAt: row.bannerEndsAt.getTime(),
    }];
  });
  return {
    slides,
    initialTime: Date.now(),
    nextStartsAt: upcoming?.bannerStartsAt?.getTime() ?? null,
  };
}

async function getEntriesMap(): Promise<Record<string, FallbackContentEntry[]>> {
  const now = Date.now();
  if (cache.entriesByKind && cache.entriesAt && now - cache.entriesAt < CACHE_TTL_MS) {
    return cache.entriesByKind;
  }

  const result = await withFastDb(() => Promise.all([
    prisma.contentEntry.findMany({
      where: { ...published, kind: { not: "organisasi" } },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 300,
    }),
    prisma.contentEntry.findMany({
      where: { ...published, kind: "organisasi" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
  ]));
  const [rows, organization] = result ?? [];

  const grouped: Record<string, FallbackContentEntry[]> = { ...defaultEntriesMap };
  if (organization) {
    grouped.organisasi = organization.map((entry) => ({ ...entry, status: published.status }));
  }
  if (rows && rows.length > 0) {
    const fromDb: Record<string, FallbackContentEntry[]> = {};
    for (const r of rows as unknown as FallbackContentEntry[]) {
      if (!fromDb[r.kind]) fromDb[r.kind] = [];
      fromDb[r.kind].push(r);
    }
    for (const [k, v] of Object.entries(fromDb)) {
      if (v.length > 0) grouped[k] = v;
    }
  }

  cache.entriesByKind = grouped;
  cache.entriesAt = Date.now();
  return grouped;
}

const officialDocumentFiles = new Map<string, { link: string; value: string; title?: string }>([
  ["formulir-f101-biodata-keluarga", { link: "/formulir-resmi/f-101.pdf", value: "PDF • 216 KB" }],
  ["formulir-f102-peristiwa-kependudukan", { link: "/formulir-resmi/f-102.pdf", value: "PDF • 212 KB" }],
  ["formulir-f201-pencatatan-sipil", {
    title: "Paket Formulir F-2.01A–F Pencatatan Sipil",
    link: "/formulir-resmi/f-201a-f.pdf",
    value: "PDF • 271 KB",
  }],
  ["sop-pelayanan-disdukcapil", {
    title: "Standar Operasional Prosedur (SOP) Pelayanan Disdukcapil",
    link: "/formulir-resmi/sop-pelayanan.pdf",
    value: "PDF • 264 KB",
  }],
]);

export function resolveOfficialDocument<
  T extends { slug?: string; link?: string | null; value?: string | null; title?: string },
>(entry: T): T {
  const currentLink = entry.link?.trim();
  if (currentLink && currentLink !== "#" && !currentLink.endsWith(".jpg")) return entry;
  const document = entry.slug ? officialDocumentFiles.get(entry.slug) : undefined;
  return document ? { ...entry, ...document } : entry;
}

const defaultGalleryImages = new Map<string, string>([
  ["pelayanan-loket-administrasi", "/images/banner-loket-disdukcapil.jpg"],
  ["pelayanan-perekaman-wilayah", "/images/banner-gedung-serang.jpg"],
  ["koordinasi-sosialisasi-adminduk", "/images/banner-pimpinan-serang.jpg"],
]);

export function resolveGalleryMedia<
  T extends { slug?: string; image?: string | null; link?: string | null },
>(entry: T): T {
  if (entry.image || (entry.link && /\.(mp4|webm)$/i.test(entry.link))) {
    return entry;
  }
  const fallbackImg = entry.slug ? defaultGalleryImages.get(entry.slug) : undefined;
  return fallbackImg ? { ...entry, image: fallbackImg } : entry;
}

export async function entries(kind: string, home = false): Promise<FallbackContentEntry[]> {
  const map = await getEntriesMap();
  const list = map[kind] || defaultEntriesMap[kind] || [];
  const visible = home ? list.filter((x) => x.showOnHomepage) : list;
  if (kind === "unduhan") {
    return visible.map((entry) => resolveOfficialDocument(entry));
  }
  if (kind === "galeri") {
    return visible.map((entry) => resolveGalleryMedia(entry));
  }
  return visible;
}

export async function entryBySlug(
  kind: string,
  slug: string
): Promise<FallbackContentEntry | null> {
  if (kind === "agenda") {
    const entry = await withFastDb(() => prisma.contentEntry.findUnique({
      where: { kind_slug: { kind, slug }, ...published },
    }));
    return entry ? { ...entry, status: published.status } : null;
  }
  if (kind === "galeri") {
    const result = await withFastDb(async () => ({
      entry: await prisma.contentEntry.findUnique({ where: { kind_slug: { kind, slug }, ...published } }),
    }));
    if (result) {
      return result.entry ? resolveGalleryMedia({ ...result.entry, status: published.status }) : null;
    }
  }
  const list = await entries(kind, false);
  return list.find((x) => x.slug === slug) || null;
}

export async function identity(): Promise<FallbackContentEntry | null> {
  const list = await entries("identitas", false);
  return list[0] || defaultEntriesMap.identitas[0] || null;
}

export async function services(): Promise<FallbackService[]> {
  const now = Date.now();
  if (cache.servicesList && cache.servicesAt && now - cache.servicesAt < CACHE_TTL_MS) {
    return cache.servicesList;
  }

  const list = await withFastDb(() =>
    prisma.service.findMany({
      where: { ...published, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      take: 100,
      include: { requirements: { orderBy: { sortOrder: "asc" } } },
    })
  );

  const resolved =
    list && list.length > 0
      ? (list as unknown as FallbackService[])
      : defaultServicesList;
  cache.servicesList = resolved;
  cache.servicesAt = Date.now();
  return resolved;
}

export async function serviceBySlug(slug: string): Promise<FallbackService | null> {
  const list = await services();
  return list.find((x) => x.slug === slug) || null;
}

export async function articles(): Promise<FallbackArticle[]> {
  const now = Date.now();
  if (cache.articlesList && cache.articlesAt && now - cache.articlesAt < CACHE_TTL_MS) {
    return cache.articlesList;
  }

  const list = await withFastDb(() =>
    prisma.article.findMany({
      where: { ...published, deletedAt: null },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 100,
      include: { category: true },
    })
  );

  const resolved =
    list && list.length > 0
      ? (list as unknown as FallbackArticle[])
      : defaultArticlesList;
  cache.articlesList = resolved;
  cache.articlesAt = Date.now();
  return resolved;
}

export async function articleBySlug(slug: string): Promise<FallbackArticle | null> {
  const list = await articles();
  return list.find((x) => x.slug === slug) || null;
}

export async function searchPortal(
  rawQuery: string,
  titlesMap: Record<string, string>
): Promise<{ title: string; href: string; type: string; summary?: string }[]> {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const [allSvc, allArt, map] = await Promise.all([
    services(),
    articles(),
    getEntriesMap(),
  ]);

  const results: { title: string; href: string; type: string; summary?: string }[] = [];

  for (const s of allSvc) {
    const reqText = (s.requirements || []).map((r) => r.description).join(" ");
    if (
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      reqText.toLowerCase().includes(q)
    ) {
      results.push({
        title: s.name,
        href: `/layanan/${s.slug}`,
        type: "Pelayanan",
        summary: s.description,
      });
    }
  }

  for (const a of allArt) {
    if (
      a.title.toLowerCase().includes(q) ||
      (a.excerpt || "").toLowerCase().includes(q) ||
      a.content.toLowerCase().includes(q)
    ) {
      results.push({
        title: a.title,
        href: `/berita/${a.slug}`,
        type: "Berita",
        summary: a.excerpt || a.content.slice(0, 140),
      });
    }
  }

  for (const kind of Object.keys(titlesMap)) {
    if (kind === "statistik") continue;
    const items = map[kind] || [];
    for (const item of items) {
      if (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || "").toLowerCase().includes(q) ||
        (item.body || "").toLowerCase().includes(q)
      ) {
        const href =
          kind === "faq"
            ? "/faq"
            : kind === "kepala_dinas"
              ? `/kepala_dinas/${item.slug}`
              : `/${kind}/${item.slug}`;
        results.push({
          title: item.title,
          href,
          type: titlesMap[kind] || "Informasi",
          summary: item.subtitle || (item.body ? item.body.slice(0, 140) : undefined),
        });
      }
    }
  }

  return results.slice(0, 40);
}

export interface DistrictStatItem {
  id: number;
  code: string;
  name: string;
  slug: string;
  maleCount: number;
  femaleCount: number;
  population: number;
  familyHeads: number;
  subdistricts: string;
  subdistrictsList: string[];
  periodLabel: string | null;
  sortOrder: number;
}

export interface PopulationSummary {
  hasData: boolean;
  totalPopulation: number;
  totalMale: number;
  totalFemale: number;
  totalFamilyHeads: number;
  totalDistricts: number;
  totalSubdistricts: number;
  periodLabel: string;
}

function parseSubdistricts(raw: string): string[] {
  return raw
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const verifiedOfficialDistrictStats: DistrictStatItem[] = [
  {
    id: 1,
    code: "36.73.01",
    name: "Serang",
    slug: "kecamatan-serang",
    maleCount: 122258,
    femaleCount: 119937,
    population: 242195,
    familyHeads: 74917,
    subdistricts:
      "Cimuncang\nCipare\nKagungan\nKaligandu\nKotabaru\nLontarbaru\nLopang\nSerang\nSukawana\nSumurpecung\nTerondol\nUnyur",
    subdistrictsList: [
      "Cimuncang",
      "Cipare",
      "Kagungan",
      "Kaligandu",
      "Kotabaru",
      "Lontarbaru",
      "Lopang",
      "Serang",
      "Sukawana",
      "Sumurpecung",
      "Terondol",
      "Unyur",
    ],
    periodLabel: "Semester I 2026",
    sortOrder: 1,
  },
  {
    id: 2,
    code: "36.73.02",
    name: "Kasemen",
    slug: "kecamatan-kasemen",
    maleCount: 63727,
    femaleCount: 60000,
    population: 123727,
    familyHeads: 36610,
    subdistricts:
      "Banten\nBendung\nKasemen\nKasunyatan\nKilasah\nMargaluyu\nMesjid Priyayi\nSawah Luhur\nTerumbu\nWarung Jaud",
    subdistrictsList: [
      "Banten",
      "Bendung",
      "Kasemen",
      "Kasunyatan",
      "Kilasah",
      "Margaluyu",
      "Mesjid Priyayi",
      "Sawah Luhur",
      "Terumbu",
      "Warung Jaud",
    ],
    periodLabel: "Semester I 2026",
    sortOrder: 2,
  },
  {
    id: 3,
    code: "36.73.06",
    name: "Taktakan",
    slug: "kecamatan-taktakan",
    maleCount: 60887,
    femaleCount: 57937,
    population: 118824,
    familyHeads: 34665,
    subdistricts:
      "Cibendung\nCilowong\nDrangong\nKalang Anyar\nKuranji\nLialang\nPancur\nPanggungjati\nSayar\nSepang\nTaktakan\nTamanbaru\nUmbul Tengah",
    subdistrictsList: [
      "Cibendung",
      "Cilowong",
      "Drangong",
      "Kalang Anyar",
      "Kuranji",
      "Lialang",
      "Pancur",
      "Panggungjati",
      "Sayar",
      "Sepang",
      "Taktakan",
      "Tamanbaru",
      "Umbul Tengah",
    ],
    periodLabel: "Semester I 2026",
    sortOrder: 3,
  },
  {
    id: 4,
    code: "36.73.03",
    name: "Walantaka",
    slug: "kecamatan-walantaka",
    maleCount: 60040,
    femaleCount: 58341,
    population: 118381,
    familyHeads: 35927,
    subdistricts:
      "Cigoong\nKalodran\nKepuren\nKiara\nLebakwangi\nNyapah\nPabuaran\nPageragung\nPasuluhan\nPengampelan\nPipitan\nTegalsari\nTeritih\nWalantaka",
    subdistrictsList: [
      "Cigoong",
      "Kalodran",
      "Kepuren",
      "Kiara",
      "Lebakwangi",
      "Nyapah",
      "Pabuaran",
      "Pageragung",
      "Pasuluhan",
      "Pengampelan",
      "Pipitan",
      "Tegalsari",
      "Teritih",
      "Walantaka",
    ],
    periodLabel: "Semester I 2026",
    sortOrder: 4,
  },
  {
    id: 5,
    code: "36.73.05",
    name: "Cipocok Jaya",
    slug: "kecamatan-cipocok-jaya",
    maleCount: 57929,
    femaleCount: 56018,
    population: 113947,
    familyHeads: 33385,
    subdistricts:
      "Banjaragung\nBanjarsari\nCipocok Jaya\nDalung\nGelam\nKarundang\nPanancangan\nTembong",
    subdistrictsList: [
      "Banjaragung",
      "Banjarsari",
      "Cipocok Jaya",
      "Dalung",
      "Gelam",
      "Karundang",
      "Panancangan",
      "Tembong",
    ],
    periodLabel: "Semester I 2026",
    sortOrder: 5,
  },
  {
    id: 6,
    code: "36.73.04",
    name: "Curug",
    slug: "kecamatan-curug",
    maleCount: 35100,
    femaleCount: 33524,
    population: 68624,
    familyHeads: 20517,
    subdistricts:
      "Cilaku\nCipete\nCurug\nCurugmanis\nKamanisan\nPancalaksana\nSukajaya\nSukalaksana\nSukawana\nTinggar",
    subdistrictsList: [
      "Cilaku",
      "Cipete",
      "Curug",
      "Curugmanis",
      "Kamanisan",
      "Pancalaksana",
      "Sukajaya",
      "Sukalaksana",
      "Sukawana",
      "Tinggar",
    ],
    periodLabel: "Semester I 2026",
    sortOrder: 6,
  },
];

export async function districtStats(): Promise<DistrictStatItem[]> {
  const now = Date.now();
  if (
    cache.districtsList &&
    cache.districtsAt &&
    now - cache.districtsAt < CACHE_TTL_MS
  ) {
    return cache.districtsList;
  }

  const rows = await withFastDb(() =>
    prisma.districtStat.findMany({
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    }),
  );

  const resolved: DistrictStatItem[] =
    rows !== null
      ? rows.map((r) => {
          const computedPop =
            r.maleCount + r.femaleCount > 0
              ? r.maleCount + r.femaleCount
              : r.population;
          return {
            id: r.id,
            code: r.code,
            name: r.name,
            slug: r.slug,
            maleCount: r.maleCount,
            femaleCount: r.femaleCount,
            population: computedPop,
            familyHeads: r.familyHeads,
            subdistricts: r.subdistricts,
            subdistrictsList: parseSubdistricts(r.subdistricts),
            periodLabel: r.periodLabel,
            sortOrder: r.sortOrder,
          };
        })
      : verifiedOfficialDistrictStats;

  try {
    const sikondang = await fetchSikondangPopulationDataset(resolved);
    if (sikondang.connected) {
      for (const item of resolved) {
        const ov =
          sikondang.districtsByNormalizedName[normalizeAreaKey(item.name)];
        if (ov) {
          item.maleCount = ov.maleCount;
          item.femaleCount = ov.femaleCount;
          item.population = ov.population;
          item.familyHeads = ov.familyHeads;
          item.periodLabel = sikondang.periodLabel;
        }
      }
    }
  } catch {
    // Keep verified MariaDB district_stats when SIKONDANG is unreachable
  }

  cache.districtsList = resolved;
  cache.districtsAt = Date.now();
  return resolved;
}

export function summarizeDistrictStats(
  districts: DistrictStatItem[],
): PopulationSummary {
  if (!districts.length) {
    return {
      hasData: false,
      totalPopulation: 0,
      totalMale: 0,
      totalFemale: 0,
      totalFamilyHeads: 0,
      totalDistricts: 0,
      totalSubdistricts: 0,
      periodLabel: "Periode belum tersedia",
    };
  }

  let totalPopulation = 0;
  let totalMale = 0;
  let totalFemale = 0;
  let totalFamilyHeads = 0;
  let totalSubdistricts = 0;

  for (const d of districts) {
    const pop =
      d.maleCount + d.femaleCount > 0
        ? d.maleCount + d.femaleCount
        : d.population;
    totalMale += d.maleCount;
    totalFemale += d.femaleCount;
    totalPopulation += pop;
    totalFamilyHeads += d.familyHeads;
    totalSubdistricts += d.subdistrictsList.length;
  }

  const periodLabel =
    districts.find((d) => d.periodLabel?.trim())?.periodLabel?.trim() ||
    "Periode belum tersedia";

  return {
    hasData: true,
    totalPopulation,
    totalMale,
    totalFemale,
    totalFamilyHeads,
    totalDistricts: districts.length,
    totalSubdistricts,
    periodLabel,
  };
}
