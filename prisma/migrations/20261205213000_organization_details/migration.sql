ALTER TABLE `content_entries`
    ADD COLUMN `organizationDuties` LONGTEXT NULL,
    ADD COLUMN `organizationScope` LONGTEXT NULL,
    ADD COLUMN `organizationServices` LONGTEXT NULL,
    ADD COLUMN `organizationDocuments` LONGTEXT NULL;

-- Isi awal resmi. Perwal Serang 119/2021, Pasal 8 sampai 11.
UPDATE `content_entries`
SET
    `subtitle` = CASE WHEN TRIM(`subtitle`) = 'Unit Pelaksana Teknis' THEN 'Pendaftaran Penduduk' ELSE `subtitle` END,
    `body` = CASE WHEN NULLIF(TRIM(`body`), '') IS NULL THEN 'Bidang ini menyelenggarakan pelayanan pendaftaran penduduk. Kepala Bidang memimpin pelaksanaan pelayanan dan bertanggung jawab kepada Kepala Dinas.' ELSE `body` END,
    `organizationDuties` = CONCAT_WS(CHAR(10), 'Menyiapkan perencanaan dan kebijakan teknis pelayanan pendaftaran penduduk.', 'Mengoordinasikan pelayanan dan penerbitan dokumen pendaftaran penduduk.', 'Mendokumentasikan dan mengevaluasi pelaksanaan pelayanan.'),
    `organizationScope` = CONCAT_WS(CHAR(10), 'Identitas penduduk.', 'Pindah datang penduduk.', 'Pendataan penduduk.'),
    `organizationServices` = CONCAT_WS(CHAR(10), 'Pencatatan Biodata Penduduk', 'Kartu Keluarga (KK) | /layanan/kartu-keluarga', 'KTP Elektronik (KTP-el) | /layanan/ktp-elektronik', 'Kartu Identitas Anak (KIA) | /layanan/kartu-identitas-anak', 'Pindah dan Datang (SKPWNI) | /layanan/pindah-datang-penduduk', 'Identitas Kependudukan Digital (IKD) | /layanan/identitas-kependudukan-digital'),
    `organizationDocuments` = CONCAT_WS(CHAR(10), 'Peraturan Wali Kota Serang Nomor 119 Tahun 2021, Pasal 8 | https://jdih.serangkota.go.id/po-content/uploads/perwal_disdukcapil_1.pdf#page=9', 'Daftar layanan resmi Disdukcapil Kota Serang | https://disdukcapil.serangkota.go.id/detailpost/layanan-disdukcapil-kota-serang-bukan-cuma-urus-ktp', 'Peraturan Presiden Nomor 96 Tahun 2018, Pasal 2 | https://peraturan.bpk.go.id/Details/97804/perpres-no-96-tahun-2018')
WHERE `kind` = 'organisasi' AND `slug` = 'bidang-pendaftaran-penduduk';

UPDATE `content_entries`
SET
    `subtitle` = CASE WHEN TRIM(`subtitle`) = 'Unit Pelaksana Teknis' THEN 'Pencatatan Sipil' ELSE `subtitle` END,
    `body` = CASE WHEN NULLIF(TRIM(`body`), '') IS NULL THEN 'Bidang ini menyelenggarakan pelayanan pencatatan sipil. Kepala Bidang memimpin pelaksanaan pelayanan dan bertanggung jawab kepada Kepala Dinas.' ELSE `body` END,
    `organizationDuties` = CONCAT_WS(CHAR(10), 'Menyiapkan perencanaan dan kebijakan teknis pencatatan sipil.', 'Mengoordinasikan pelayanan dan penerbitan dokumen pencatatan sipil.', 'Mendokumentasikan dan mengevaluasi pelaksanaan pelayanan.'),
    `organizationScope` = CONCAT_WS(CHAR(10), 'Kelahiran dan kematian.', 'Perkawinan dan perceraian.', 'Perubahan status anak dan pewarganegaraan.'),
    `organizationServices` = CONCAT_WS(CHAR(10), 'Akta Kelahiran | /layanan/akta-kelahiran', 'Akta Kematian | /layanan/akta-kematian', 'Akta Perkawinan | /layanan/akta-perkawinan', 'Akta Perceraian', 'Pencatatan Pengakuan dan Pengesahan Anak'),
    `organizationDocuments` = CONCAT_WS(CHAR(10), 'Peraturan Wali Kota Serang Nomor 119 Tahun 2021, Pasal 9 | https://jdih.serangkota.go.id/po-content/uploads/perwal_disdukcapil_1.pdf#page=10', 'Daftar layanan resmi Disdukcapil Kota Serang | https://disdukcapil.serangkota.go.id/detailpost/layanan-disdukcapil-kota-serang-bukan-cuma-urus-ktp')
WHERE `kind` = 'organisasi' AND `slug` = 'bidang-pencatatan-sipil';

UPDATE `content_entries`
SET
    `title` = CASE WHEN TRIM(`title`) = 'Bidang Pengelolaan Informasi Administrasi Kependudukan (PIAK)' THEN 'Bidang Pengelolaan Informasi dan Administrasi Kependudukan' ELSE `title` END,
    `body` = CASE WHEN NULLIF(TRIM(`body`), '') IS NULL THEN 'Bidang ini mengelola sistem informasi dan data administrasi kependudukan. Kepala Bidang bertanggung jawab kepada Kepala Dinas.' ELSE `body` END,
    `organizationDuties` = CONCAT_WS(CHAR(10), 'Menyiapkan perencanaan dan kebijakan teknis pengelolaan informasi administrasi kependudukan.', 'Mengoordinasikan dan mengawasi pelaksanaan pengelolaan sistem dan data.', 'Mengevaluasi pelaksanaan pengelolaan informasi administrasi kependudukan.'),
    `organizationScope` = CONCAT_WS(CHAR(10), 'Pengelolaan Sistem Informasi Administrasi Kependudukan (SIAK).', 'Pengolahan dan penyajian data kependudukan.', 'Tata kelola teknologi informasi dan komunikasi serta sumber daya manusia.'),
    `organizationDocuments` = CONCAT_WS(CHAR(10), 'Peraturan Wali Kota Serang Nomor 119 Tahun 2021, Pasal 10 | https://jdih.serangkota.go.id/po-content/uploads/perwal_disdukcapil_1.pdf#page=11', 'Panduan SIAK Disdukcapil Kota Serang | https://disdukcapil.serangkota.go.id/pages/panduan-siak-disdukcapil-kota-serang')
WHERE `kind` = 'organisasi' AND `slug` = 'bidang-piak';

UPDATE `content_entries`
SET
    `body` = CASE WHEN NULLIF(TRIM(`body`), '') IS NULL THEN 'Bidang ini menangani pemanfaatan data dan dokumen kependudukan, kerja sama, serta inovasi pelayanan. Kepala Bidang bertanggung jawab kepada Kepala Dinas.' ELSE `body` END,
    `organizationDuties` = CONCAT_WS(CHAR(10), 'Menyiapkan perencanaan dan kebijakan teknis pemanfaatan data serta inovasi pelayanan.', 'Mengoordinasikan pemanfaatan data dan dokumen kependudukan, kerja sama, serta inovasi pelayanan.', 'Melaksanakan dan mengevaluasi kegiatan pada lingkup bidang.'),
    `organizationScope` = CONCAT_WS(CHAR(10), 'Pemanfaatan data dan dokumen kependudukan.', 'Kerja sama administrasi kependudukan.', 'Pengembangan inovasi pelayanan.'),
    `organizationDocuments` = 'Peraturan Wali Kota Serang Nomor 119 Tahun 2021, Pasal 11 | https://jdih.serangkota.go.id/po-content/uploads/perwal_disdukcapil_1.pdf#page=12'
WHERE `kind` = 'organisasi' AND `slug` = 'bidang-inovasi-pelayanan';
