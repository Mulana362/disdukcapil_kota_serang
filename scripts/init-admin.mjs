import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import mariadb from "mariadb";
import leadershipProfiles from "../lib/leadership-profiles.json" with { type: "json" };
import organizationProfiles from "../lib/organization-profiles.json" with { type: "json" };

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

const seedCategories = [
  ["Pelayanan", "pelayanan", "Informasi penyelenggaraan pelayanan kependudukan"],
  ["Informasi Publik", "informasi-publik", "Pengumuman dan panduan resmi bagi masyarakat"],
  ["Pencatatan Sipil", "pencatatan-sipil", "Layanan akta kelahiran, kematian, dan pencatatan sipil"],
];

const seedServices = [
  {
    name: "KTP Elektronik (KTP-el)",
    slug: "ktp-elektronik",
    description: "Penerbitan baru bagi penduduk berusia 17 tahun atau sudah kawin, penggantian fisik karena rusak atau hilang, serta pemutakhiran elemen data kependudukan.",
    procedure: "1. Mengambil nomor antrean pelayanan di loket pendaftaran.\n2. Menyerahkan kelengkapan berkas persyaratan kepada petugas.\n3. Verifikasi dan validasi data oleh petugas pelayanan.\n4. Perekaman data biometrik bagi pemohon baru.\n5. Pencetakan fisik KTP-el dan penyerahan dokumen kepada pemohon.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "IdCard",
    sortOrder: 1,
    reqs: [
      "Fotokopi Kartu Keluarga (KK) yang masih berlaku",
      "Berusia genap 17 tahun atau telah/pernah kawin",
      "Surat Keterangan Kehilangan dari Kepolisian (khusus KTP-el hilang)",
      "Membawa fisik KTP-el lama (khusus KTP-el rusak atau ubah data)",
    ],
  },
  {
    name: "Kartu Keluarga (KK)",
    slug: "kartu-keluarga",
    description: "Penerbitan Kartu Keluarga baru, penambahan atau pengurangan anggota keluarga, perubahan elemen data, serta pembaruan alamat domisili.",
    procedure: "1. Pemohon mengajukan permohonan pada loket pendaftaran penduduk.\n2. Pemeriksaan dan verifikasi kelengkapan berkas persyaratan.\n3. Pemutakhiran data keluarga dalam SIAK.\n4. Pengesahan dan pencetakan Kartu Keluarga dengan TTE.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "Users",
    sortOrder: 2,
    reqs: [
      "Kartu Keluarga asli sebelumnya",
      "Buku Nikah atau Kutipan Akta Perkawinan (bagi peristiwa perkawinan)",
      "Surat Keterangan Kelahiran dari fasilitas kesehatan (jika penambahan anak)",
      "Formulir pendaftaran peristiwa kependudukan yang telah diisi",
    ],
  },
  {
    name: "Kartu Identitas Anak (KIA)",
    slug: "kartu-identitas-anak",
    description: "Penerbitan identitas kependudukan resmi bagi penduduk anak berusia 0 sampai dengan kurang dari 17 tahun dan belum kawin.",
    procedure: "1. Orang tua atau wali menyerahkan berkas persyaratan pada loket pelayanan.\n2. Verifikasi biodata anak pada pangkalan data kependudukan.\n3. Penerbitan dan pencetakan fisik Kartu Identitas Anak.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "Baby",
    sortOrder: 3,
    reqs: [
      "Fotokopi Kutipan Akta Kelahiran anak",
      "Fotokopi Kartu Keluarga orang tua atau wali",
      "Fotokopi KTP-el kedua orang tua atau wali",
      "Pasfoto anak berwarna ukuran 2x3 (khusus usia 5–16 tahun)",
    ],
  },
  {
    name: "Akta Kelahiran",
    slug: "akta-kelahiran",
    description: "Pencatatan peristiwa kelahiran dan penerbitan Kutipan Akta Kelahiran sebagai dokumen autentik identitas hukum anak.",
    procedure: "1. Penyerahan berkas persyaratan pada loket pencatatan sipil.\n2. Verifikasi dokumen oleh pejabat pencatatan sipil.\n3. Pencatatan pada register akta kelahiran dan pengesahan TTE.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "FileText",
    sortOrder: 4,
    reqs: [
      "Surat Keterangan Kelahiran dari fasilitas kesehatan",
      "Buku Nikah atau Kutipan Akta Perkawinan orang tua",
      "Kartu Keluarga dan KTP-el kedua orang tua",
      "Fotokopi KTP-el 2 (dua) orang saksi",
    ],
  },
  {
    name: "Akta Kematian",
    slug: "akta-kematian",
    description: "Pencatatan peristiwa kematian penduduk untuk pemutakhiran data kependudukan serta keperluan administrasi hukum ahli waris.",
    procedure: "1. Pelaporan peristiwa kematian oleh keluarga di loket pencatatan sipil.\n2. Pemeriksaan kelengkapan berkas.\n3. Penerbitan Kutipan Akta Kematian dan pemutakhiran KK.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "FileText",
    sortOrder: 5,
    reqs: [
      "Surat Kematian dari fasilitas kesehatan atau pejabat berwenang",
      "KTP-el dan Kartu Keluarga almarhum atau almarhumah",
      "Fotokopi KTP-el pelapor dan 2 (dua) orang saksi",
    ],
  },
  {
    name: "Pindah dan Datang (SKPWNI)",
    slug: "pindah-datang-penduduk",
    description: "Penerbitan Surat Keterangan Pindah Warga Negara Indonesia (SKPWNI) dan pendaftaran kedatangan penduduk antarwilayah.",
    procedure: "1. Pemohon mengajukan permohonan perpindahan domisili.\n2. Verifikasi data kependudukan pada sistem SIAK.\n3. Penerbitan SKPWNI dengan Tanda Tangan Elektronik.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "MapPin",
    sortOrder: 6,
    reqs: [
      "Kartu Keluarga asli pemohon",
      "KTP-el pemohon dan anggota keluarga yang turut berpindah",
      "Formulir permohonan pindah kependudukan",
    ],
  },
  {
    name: "Identitas Kependudukan Digital (IKD)",
    slug: "identitas-kependudukan-digital",
    description: "Pelayanan aktivasi Identitas Kependudukan Digital pada perangkat ponsel pintar sesuai ketentuan Kementerian Dalam Negeri.",
    procedure: "1. Mengunduh aplikasi resmi IKD.\n2. Mengisi NIK, email aktif, dan nomor telepon.\n3. Memindai kode QR verifikasi di hadapan petugas Disdukcapil.",
    duration: "Layanan aktivasi langsung",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "Smartphone",
    sortOrder: 7,
    reqs: [
      "Telah memiliki KTP-el atau selesai perekaman biometrik",
      "Memiliki ponsel pintar dengan koneksi internet",
      "Memiliki email aktif dan nomor telepon pribadi",
    ],
  },
  {
    name: "Layanan Administrasi Lainnya",
    slug: "akta-perkawinan",
    description: "Pencatatan peristiwa perkawinan non-Islam, perceraian, pengakuan serta pengesahan anak, dan layanan dokumen kependudukan lainnya.",
    procedure: "1. Menyerahkan berkas sesuai peristiwa penting.\n2. Verifikasi dokumen oleh petugas pencatatan sipil.\n3. Penerbitan kutipan akta dan pemutakhiran KK.",
    duration: "Sesuai standar pelayanan",
    cost: "Sesuai ketentuan peraturan perundang-undangan",
    icon: "FileText",
    sortOrder: 8,
    reqs: [
      "Surat keterangan peristiwa penting dari lembaga berwenang",
      "KTP-el, Kartu Keluarga, dan Akta Kelahiran pemohon",
      "Fotokopi KTP-el 2 (dua) orang saksi",
    ],
  },
];

const seedEntries = [
  ["identitas", "Disdukcapil Kota Serang", "Dinas Kependudukan dan Pencatatan Sipil Pemerintah Kota Serang", "identitas-instansi", "Portal informasi resmi Dinas Kependudukan dan Pencatatan Sipil Pemerintah Kota Serang, Provinsi Banten.", "/", null, null, 1],
  ["banner", "Informasi Administrasi Kependudukan Kota Serang", "DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL KOTA SERANG", "informasi-adminduk-kota-serang", "Temukan informasi mengenai profil dinas, jenis pelayanan, persyaratan dokumen, prosedur administrasi kependudukan, serta informasi publik Disdukcapil Kota Serang.", "/layanan", null, null, 1],
  ["kepala_dinas", "Kepala Dinas Kependudukan dan Pencatatan Sipil Kota Serang", "Kepala Dinas Disdukcapil Kota Serang", "kepala-dinas-disdukcapil", "Selamat datang di portal informasi resmi Dinas Kependudukan dan Pencatatan Sipil Kota Serang. Portal ini disediakan sebagai sarana penyampaian informasi publik mengenai profil instansi, jenis pelayanan, persyaratan dokumen, alur prosedur administrasi kependudukan, serta publikasi kegiatan kedinasan bagi masyarakat Kota Serang.", "/profil", "Disdukcapil Kota Serang", null, 1],
  ["profil", "Sejarah & Profil Dinas", "Identitas Kelembagaan", "profil-dinas", "Dinas Kependudukan dan Pencatatan Sipil Kota Serang merupakan unsur pelaksana urusan pemerintahan daerah di bidang administrasi kependudukan dan pencatatan sipil yang berkedudukan di bawah dan bertanggung jawab kepada Wali Kota Serang melalui Sekretaris Daerah.", "/layanan", "Profil Instansi", null, 1],
  ["profil", "Visi dan Misi", "Arah Kebijakan Pelayanan", "visi-misi", "Arah penyelenggaraan administrasi kependudukan Disdukcapil Kota Serang berpedoman pada RPJMD Pemerintah Kota Serang serta standar pelayanan publik nasional.", null, "Kebijakan Dinas", null, 2],
  ["profil", "Tugas Pokok dan Fungsi", "Urusan Pemerintahan Daerah", "tugas-pokok-dan-fungsi", "Dinas Kependudukan dan Pencatatan Sipil Kota Serang mempunyai tugas membantu Wali Kota melaksanakan urusan pemerintahan di bidang administrasi kependudukan dan pencatatan sipil.", null, "Tugas & Fungsi", null, 3],
  ["profil", "Maklumat Pelayanan", "Standar Pelayanan Publik", "maklumat-pelayanan", "Menyelenggarakan pelayanan administrasi kependudukan sesuai dengan standar pelayanan publik yang telah ditetapkan serta menjunjung kepastian persyaratan, prosedur, waktu penyelesaian, dan akuntabilitas.", null, "Standar Pelayanan", null, 4],
  ["pengumuman", "Informasi Ketentuan dan Tata Cara Pengajuan Dokumen Kependudukan", "Informasi Pelayanan", "ketentuan-pengajuan-dokumen-kependudukan", "Pemohon layanan administrasi kependudukan diimbau mempersiapkan dokumen persyaratan lengkap sebelum mengunjungi loket pelayanan.", "/layanan", "Pemberitahuan", "2026-02-01", 1],
  ["pengumuman", "Informasi Aktivasi Identitas Kependudukan Digital (IKD)", "Layanan Digital", "informasi-aktivasi-ikd", "Penduduk yang telah memiliki KTP-el dapat melakukan aktivasi Identitas Kependudukan Digital dengan verifikasi pada loket pelayanan Disdukcapil Kota Serang.", "/layanan/identitas-kependudukan-digital", "Informasi Resmi", "2026-01-15", 2],
  ["agenda", "Pelayanan Perekaman KTP-el bagi Penduduk Usia Pemula", "Wilayah Kota Serang", "pelayanan-perekaman-ktp-el-pemula", "Pelaksanaan layanan perekaman data biometrik KTP-el bagi penduduk yang memasuki usia 17 tahun sesuai jadwal koordinasi wilayah.", null, "08:00 – 16:00 WIB", "2026-03-05", 1],
  ["agenda", "Sosialisasi Penerapan Identitas Kependudukan Digital", "Pemerintah Kota Serang", "sosialisasi-penerapan-ikd", "Kegiatan sosialisasi dan pendampingan teknis aktivasi aplikasi Identitas Kependudukan Digital bagi masyarakat dan perangkat daerah.", null, "08:00 – 16:00 WIB", "2026-03-12", 2],
  ["galeri", "Pelayanan Loket Administrasi Kependudukan", "Pelayanan Tatap Muka", "pelayanan-loket-administrasi", "Dokumentasi kegiatan pelayanan pendaftaran penduduk dan pencatatan sipil pada loket kantor Disdukcapil Kota Serang.", null, "Arsip Dokumentasi", "2026-01-20", 1],
  ["galeri", "Pelayanan Perekaman Kependudukan Wilayah", "Pelayanan Lapangan", "pelayanan-perekaman-wilayah", "Dokumentasi pelaksanaan kegiatan pelayanan perekaman data kependudukan di wilayah kecamatan Kota Serang.", null, "Arsip Dokumentasi", "2026-02-05", 2],
  ["galeri", "Koordinasi dan Sosialisasi Dokumen Kependudukan", "Kegiatan Kedinasan", "koordinasi-sosialisasi-adminduk", "Dokumentasi kegiatan sosialisasi ketentuan administrasi kependudukan bersama pemangku kepentingan terkait.", null, "Arsip Dokumentasi", "2026-02-12", 3],
  ["unduhan", "Formulir F-1.01 Biodata Keluarga", "Formulir Pendaftaran Penduduk", "formulir-f101-biodata-keluarga", "Formulir pendaftaran dan pemutakhiran biodata keluarga sesuai ketentuan administrasi kependudukan.", "/formulir-resmi/f-101.pdf", "PDF • 216 KB", null, 1],
  ["unduhan", "Formulir F-1.02 Pendaftaran Peristiwa Kependudukan", "Formulir Pendaftaran Penduduk", "formulir-f102-peristiwa-kependudukan", "Formulir permohonan layanan dokumen pendaftaran penduduk seperti KTP-el, Kartu Keluarga, dan KIA.", "/formulir-resmi/f-102.pdf", "PDF • 212 KB", null, 2],
  ["unduhan", "Paket Formulir F-2.01A–F Pencatatan Sipil", "Formulir Pencatatan Sipil", "formulir-f201-pencatatan-sipil", "Formulir pelaporan pencatatan peristiwa penting seperti kelahiran, kematian, dan perkawinan.", "/formulir-resmi/f-201a-f.pdf", "PDF • 271 KB", null, 3],
  ["unduhan", "Standar Operasional Prosedur (SOP) Pelayanan Disdukcapil", "Pedoman Teknis Pelayanan", "sop-pelayanan-disdukcapil", "Dokumen standar operasional prosedur alur pelayanan administrasi kependudukan dan pencatatan sipil.", "/formulir-resmi/sop-pelayanan.pdf", "PDF • 264 KB", null, 4],
  ["statistik", "Layanan Pendaftaran Penduduk", "Cakupan Layanan", "layanan-pendaftaran-penduduk", "Meliputi penerbitan KTP Elektronik, Kartu Keluarga, Kartu Identitas Anak, serta Surat Keterangan Pindah WNI.", null, "4 Jenis", null, 1],
  ["statistik", "Layanan Pencatatan Sipil", "Peristiwa Penting", "layanan-pencatatan-sipil", "Meliputi penerbitan Kutipan Akta Kelahiran, Akta Kematian, Akta Perkawinan, dan pencatatan sipil lainnya.", null, "Terpadu", null, 2],
  ["statistik", "Wilayah Administrasi", "Kota Serang, Banten", "wilayah-administrasi-kota-serang", "Melayani seluruh penduduk di 6 kecamatan dan 67 kelurahan pada wilayah administratif Kota Serang.", null, "6 Kec.", null, 3],
  ["statistik", "Sistem Informasi Terpusat", "Infrastruktur Data", "sistem-informasi-siak", "Pengelolaan administrasi kependudukan terintegrasi melalui Sistem Informasi Administrasi Kependudukan (SIAK) Terpusat.", null, "SIAK", null, 4],
  ["faq", "Bagaimana prosedur permohonan penggantian KTP-el yang rusak atau hilang?", "KTP Elektronik", "prosedur-ktp-el-rusak-hilang", "Pemohon melampirkan fotokopi Kartu Keluarga dan surat keterangan kehilangan dari kepolisian (jika hilang) atau membawa fisik KTP-el lama (jika rusak) ke loket pelayanan Disdukcapil.", null, null, null, 1],
  ["faq", "Apa saja tahapan aktivasi Identitas Kependudukan Digital (IKD)?", "Layanan Digital", "langkah-aktivasi-ikd", "Mengunduh aplikasi IKD resmi, mengisi biodata, melakukan verifikasi wajah, lalu memindai kode QR verifikasi bersama petugas loket Disdukcapil.", null, null, null, 2],
  ["faq", "Bagaimana ketentuan pendaftaran peristiwa perpindahan domisili?", "Pindah Datang", "ketentuan-pindah-domisili", "Pemohon membawa Kartu Keluarga asli serta mengisi formulir kepindahan di loket pelayanan untuk penerbitan SKPWNI.", null, null, null, 3],
  ["faq", "Di mana masyarakat dapat memperoleh formulir permohonan dokumen kependudukan?", "Formulir Publik", "formulir-permohonan-dokumen", "Formulir F-1.01, F-1.02, dan F-2.01 tersedia melalui menu Dokumen & Formulir pada portal ini atau langsung di loket informasi Disdukcapil.", null, null, null, 4],
  ["kontak", "Kantor Disdukcapil Kota Serang", "Pemerintah Kota Serang, Provinsi Banten", "kantor-disdukcapil", "Pelayanan tatap muka administrasi kependudukan dan pencatatan sipil diselenggarakan setiap hari Senin – Jumat pukul 08:00 – 16:00 WIB.", null, "Senin – Jumat (08:00 – 16:00)", null, 1],
  ["kontak", "Layanan Informasi & Konsultasi", "Loket Informasi & Pengaduan Resmi", "layanan-informasi", "Kanal resmi konsultasi persyaratan dokumen dan penyampaian pengaduan pelayanan administrasi kependudukan pada hari Senin – Jumat pukul 08:00 – 16:00 WIB.", null, "08:00 – 16:00 WIB", null, 2],
  ["kontak", "Facebook Resmi", "Disdukcapil Kota Serang", "facebook-disdukcapil", "Kanal Facebook resmi publikasi kegiatan dan layanan administrasi kependudukan Kota Serang.", "https://www.facebook.com/disdukcapilkotaserang", "Media Sosial", null, 3],
  ["kontak", "Instagram Resmi", "@disdukcapilkotaserang", "instagram-disdukcapil", "Kanal Instagram resmi pengumuman, infografis persyaratan, dan edukasi layanan adminduk.", "https://www.instagram.com/disdukcapilkotaserang", "Media Sosial", null, 4],
  ["kontak", "TikTok Resmi", "@disdukcapilkotaserang", "tiktok-disdukcapil", "Kanal TikTok resmi video singkat panduan dan sosialisasi administrasi kependudukan.", "https://www.tiktok.com/@disdukcapilkotaserang", "Media Sosial", null, 5],
  ["kontak", "X (Twitter) Resmi", "@dukcapilserang", "x-twitter-disdukcapil", "Kanal X (Twitter) resmi pembaruan informasi pelayanan publik Disdukcapil Kota Serang.", "https://x.com/dukcapilserang", "Media Sosial", null, 6],
  ["kontak", "YouTube Resmi", "Disdukcapil Kota Serang", "youtube-disdukcapil", "Kanal YouTube resmi dokumentasi kegiatan dan sosialisasi pelayanan kependudukan.", "https://www.youtube.com/@disdukcapilkotaserang", "Media Sosial", null, 7],
];

const seedArticles = [
  [
    "Penyelenggaraan Pelayanan Administrasi Kependudukan Terpadu di Kota Serang",
    "penyelenggaraan-pelayanan-adminduk-terpadu",
    "Informasi umum mengenai penyelenggaraan pendaftaran penduduk dan pencatatan sipil pada Disdukcapil Kota Serang.",
    "Dinas Kependudukan dan Pencatatan Sipil Kota Serang menyelenggarakan pelayanan pendaftaran penduduk dan pencatatan sipil bagi masyarakat Kota Serang.\n\nMelalui portal informasi ini, masyarakat dapat memeriksa rincian persyaratan dokumen, tahapan prosedur pengurusan, serta formulir resmi yang diperlukan sebelum mengajukan permohonan pada loket pelayanan.",
    "pelayanan",
    "2026-02-18",
  ],
  [
    "Panduan Umum Pemanfaatan Identitas Kependudukan Digital (IKD)",
    "panduan-umum-pemanfaatan-ikd",
    "Penjelasan ketentuan dan langkah aktivasi aplikasi Identitas Kependudukan Digital bagi penduduk yang telah memiliki KTP-el.",
    "Identitas Kependudukan Digital (IKD) merupakan informasi elektronik yang merepresentasikan dokumen kependudukan dalam aplikasi digital melalui ponsel pintar.\n\nProses aktivasi dilakukan mulai dari pengunduhan aplikasi resmi Kementerian Dalam Negeri, verifikasi wajah, hingga pemindaian kode QR langsung bersama petugas loket Disdukcapil.",
    "informasi-publik",
    "2026-02-10",
  ],
  [
    "Ketertiban Pelaporan Peristiwa Penting Pencatatan Sipil",
    "ketertiban-pelaporan-pencatatan-sipil",
    "Pentingnya pencatatan kelahiran, kematian, dan perubahan status kependudukan guna menjaga keakuratan data penduduk Kota Serang.",
    "Pelaporan peristiwa penting kependudukan seperti kelahiran dan kematian menjamin kepastian hukum bagi setiap warga negara.\n\nMasyarakat dapat memeriksa daftar persyaratan berkas pencatatan sipil serta mengunduh formulir F-2.01 melalui portal Disdukcapil Kota Serang.",
    "pencatatan-sipil",
    "2026-01-28",
  ],
];

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL belum dikonfigurasi di .env");
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 191
    || !password || password.length < 12 || password.length > 128) {
    throw new Error("Siapkan ADMIN_EMAIL dan ADMIN_PASSWORD (12–128 karakter) untuk akun Admin utama.");
  }

  const url = new URL(process.env.DATABASE_URL);
  const conn = await mariadb.createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    connectTimeout: 10000,
  });

  const name = "Admin Disdukcapil";
  const pwHash = hashPassword(password);
  const now = new Date();

  console.log("Memigrasikan dan menyiapkan akun Admin...");
  await conn.query(
    `UPDATE users
     SET role = 'ADMIN',
         name = CASE WHEN name = 'Super Admin Disdukcapil' THEN 'Admin Disdukcapil' ELSE name END
     WHERE role = 'SUPER_ADMIN'`
  ).catch(() => undefined);

  await conn.query(
    `INSERT INTO users (name, email, passwordHash, role, isActive, createdAt, updatedAt)
     VALUES (?, ?, ?, 'ADMIN', 1, ?, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       passwordHash = VALUES(passwordHash),
       role = 'ADMIN',
       isActive = 1,
       updatedAt = VALUES(updatedAt)`,
    [name, email, pwHash, now, now]
  );

  const [adminRow] = await conn.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
  const adminId = Number(adminRow.id);

  console.log("Mengisi data kategori, layanan, berita, dan konten portal awal...");
  for (const [catName, catSlug, catDesc] of seedCategories) {
    await conn.query(
      `INSERT IGNORE INTO categories (name, slug, description, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?)`,
      [catName, catSlug, catDesc, now, now]
    );
  }

  for (const svc of seedServices) {
    await conn.query(
      `INSERT IGNORE INTO services (name, slug, description, \`procedure\`, duration, cost, icon, status, sortOrder, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', ?, ?, ?)`,
      [svc.name, svc.slug, svc.description, svc.procedure, svc.duration, svc.cost, svc.icon, svc.sortOrder, now, now]
    );
    const [svcRow] = await conn.query("SELECT id FROM services WHERE slug = ? LIMIT 1", [svc.slug]);
    if (svcRow) {
      const [{ cnt }] = await conn.query("SELECT COUNT(*) AS cnt FROM service_requirements WHERE serviceId = ?", [svcRow.id]);
      if (Number(cnt) === 0) {
        for (let i = 0; i < svc.reqs.length; i++) {
          await conn.query(
            `INSERT INTO service_requirements (serviceId, description, isRequired, sortOrder, createdAt, updatedAt)
             VALUES (?, ?, 1, ?, ?, ?)`,
            [svcRow.id, svc.reqs[i], i + 1, now, now]
          );
        }
      }
    }
  }

  for (const [kind, title, subtitle, slug, body, link, val, evDate, order] of seedEntries) {
    await conn.query(
      `INSERT IGNORE INTO content_entries (kind, title, subtitle, slug, body, link, \`value\`, eventDate, sortOrder, status, showOnHomepage, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', 1, ?, ?)`,
      [kind, title, subtitle, slug, body, link, val, evDate ? new Date(evDate) : null, order, now, now]
    );
  }

  for (const [index, profile] of organizationProfiles.entries()) {
    await conn.query(
      `INSERT IGNORE INTO content_entries
       (kind, title, subtitle, slug, body, \`value\`, organizationDuties, organizationScope,
        organizationServices, organizationDocuments, sortOrder, status, showOnHomepage, createdAt, updatedAt)
       VALUES ('organisasi', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', 1, ?, ?)`,
      [profile.title, profile.subtitle, profile.slug, profile.body, profile.value, profile.organizationDuties,
        profile.organizationScope, profile.organizationServices, profile.organizationDocuments, index + 1, now, now]
    );
  }

  for (const [index, profile] of leadershipProfiles.entries()) {
    await conn.query(
      `INSERT IGNORE INTO content_entries
       (kind, title, subtitle, slug, body, link, \`value\`, image, educationHistory, careerHistory,
        sortOrder, status, showOnHomepage, createdAt, updatedAt)
       VALUES ('pimpinan', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', 1, ?, ?)`,
      [profile.title, profile.subtitle, profile.slug, profile.body, profile.link, profile.value,
        profile.image, profile.educationHistory, profile.careerHistory, index + 1, now, now]
    );
  }

  await conn.query(
    `UPDATE content_entries
     SET body = 'Pelayanan tatap muka administrasi kependudukan dan pencatatan sipil diselenggarakan setiap hari Senin – Jumat pukul 08:00 – 16:00 WIB.',
         \`value\` = 'Senin – Jumat (08:00 – 16:00)'
     WHERE kind = 'kontak' AND slug = 'kantor-disdukcapil'`
  );
  await conn.query(
    `UPDATE content_entries
     SET body = 'Kanal resmi konsultasi persyaratan dokumen dan penyampaian pengaduan pelayanan administrasi kependudukan pada hari Senin – Jumat pukul 08:00 – 16:00 WIB.',
         \`value\` = '08:00 – 16:00 WIB'
     WHERE kind = 'kontak' AND slug = 'layanan-informasi'`
  );
  await conn.query(
    `UPDATE content_entries
     SET \`value\` = '08:00 – 16:00 WIB'
     WHERE kind = 'agenda' AND \`value\` = 'Jam Kerja Pemerintahan'`
  );

  const officialPdfUpdates = [
    ["formulir-f101-biodata-keluarga", "Formulir F-1.01 Biodata Keluarga", "/formulir-resmi/f-101.pdf", "PDF • 216 KB"],
    ["formulir-f102-peristiwa-kependudukan", "Formulir F-1.02 Pendaftaran Peristiwa Kependudukan", "/formulir-resmi/f-102.pdf", "PDF • 212 KB"],
    ["formulir-f201-pencatatan-sipil", "Paket Formulir F-2.01A–F Pencatatan Sipil", "/formulir-resmi/f-201a-f.pdf", "PDF • 271 KB"],
    ["sop-pelayanan-disdukcapil", "Standar Operasional Prosedur (SOP) Pelayanan Disdukcapil", "/formulir-resmi/sop-pelayanan.pdf", "PDF • 264 KB"],
  ];
  for (const [docSlug, docTitle, docLink, docVal] of officialPdfUpdates) {
    await conn.query(
      `UPDATE content_entries
       SET title = ?, link = ?, \`value\` = ?
       WHERE kind = 'unduhan' AND slug = ? AND (link IS NULL OR link = '#' OR link LIKE '%.jpg')`,
      [docTitle, docLink, docVal, docSlug]
    );
  }

  for (const [title, slug, excerpt, content, catSlug, pubDate] of seedArticles) {
    const [cat] = await conn.query("SELECT id FROM categories WHERE slug = ? LIMIT 1", [catSlug]);
    await conn.query(
      `INSERT IGNORE INTO articles (title, slug, excerpt, content, status, views, publishedAt, authorId, categoryId, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, 'PUBLISHED', 0, ?, ?, ?, ?, ?)`,
      [title, slug, excerpt, content, new Date(pubDate), adminId, cat ? cat.id : null, now, now]
    );
  }

  console.log("========================================");
  console.log("DATABASE & DATA AWAL BERHASIL DISIAPKAN!");
  console.log(`Email    : ${email}`);
  console.log("========================================");

  await conn.end();
}

main().catch((err) => {
  console.error("Gagal menginisialisasi database:", err.message);
  process.exit(1);
});
