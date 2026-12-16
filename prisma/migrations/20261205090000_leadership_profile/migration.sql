ALTER TABLE `content_entries`
    ADD COLUMN `educationHistory` LONGTEXT NULL,
    ADD COLUMN `careerHistory` LONGTEXT NULL;

-- Profiles verified against PPID Kota Serang. Preserve locally edited content and photos.
UPDATE `content_entries`
SET
    `subtitle` = COALESCE(NULLIF(TRIM(`subtitle`), ''), 'Wali Kota Serang'),
    `body` = CASE
        WHEN NULLIF(TRIM(`body`), '') IS NULL
          OR TRIM(`body`) = 'Memimpin penyelenggaraan urusan pemerintahan daerah Kota Serang serta pembinaan penyelenggaraan pelayanan publik di lingkungan Pemerintah Kota Serang.'
        THEN 'H. Budi Rustandi, S.E., lahir di Serang pada 28 November 1979. Ia berlatar belakang sebagai pengusaha dan pernah menjabat Wakil Ketua serta Ketua DPRD Kota Serang. Ia dilantik sebagai Wali Kota Serang pada 20 Februari 2025 bersama Wakil Wali Kota Nur Agis Aulia.'
        ELSE `body`
    END,
    `value` = CASE
        WHEN NULLIF(TRIM(`value`), '') IS NULL OR TRIM(`value`) = 'Pemerintah Kota Serang' THEN '2025–2030'
        ELSE `value`
    END,
    `link` = CASE
        WHEN NULLIF(TRIM(`link`), '') IS NULL OR TRIM(`link`) IN ('#', '/profil')
        THEN 'https://ppid.serangkota.go.id/profil/walikota-serang'
        ELSE `link`
    END,
    `image` = COALESCE(NULLIF(`image`, ''), 'https://ppid.serangkota.go.id/po-content/uploads/wali-kota-serang.png'),
    `educationHistory` = CONCAT_WS(CHAR(10),
        'STIE Bina Bangsa — Sarjana Ekonomi (2015–2019)', 'SMA YP-17 Kota Serang (1995–1998)',
        'SMPN Kasemen (1992–1995)', 'SDN Kasemen (1986–1992)'),
    `careerHistory` = CONCAT_WS(CHAR(10),
        'Wali Kota Serang (2025–2030)', 'Ketua DPRD Kota Serang (2019–2024)',
        'Wakil Ketua DPRD Kota Serang (2014–2019)', 'Ketua DPC Gerindra Kota Serang (2014–2024)')
WHERE `kind` = 'pimpinan' AND LOWER(`title`) LIKE '%budi rustandi%'
  AND (`slug` = 'wali-kota-serang' OR LOWER(TRIM(`subtitle`)) = 'wali kota serang');

UPDATE `content_entries`
SET
    `subtitle` = COALESCE(NULLIF(TRIM(`subtitle`), ''), 'Wakil Wali Kota Serang'),
    `body` = CASE
        WHEN NULLIF(TRIM(`body`), '') IS NULL
          OR TRIM(`body`) = 'Membantu Wali Kota dalam memimpin pelaksanaan urusan pemerintahan daerah serta koordinasi peningkatan kualitas pelayanan administrasi publik di Kota Serang.'
        THEN 'Nur Agis Aulia, S.Sos., lahir di Serang pada 21 April 1989. Ia menempuh pendidikan Pembangunan Sosial dan Kesejahteraan di Universitas Gadjah Mada dan pernah menjadi anggota DPRD Kota Serang. Ia dilantik sebagai Wakil Wali Kota Serang pada 20 Februari 2025 bersama Wali Kota Budi Rustandi.'
        ELSE `body`
    END,
    `value` = CASE
        WHEN NULLIF(TRIM(`value`), '') IS NULL OR TRIM(`value`) = 'Pemerintah Kota Serang' THEN '2025–2030'
        ELSE `value`
    END,
    `link` = CASE
        WHEN NULLIF(TRIM(`link`), '') IS NULL OR TRIM(`link`) IN ('#', '/profil')
        THEN 'https://ppid.serangkota.go.id/profil/wakil-walikota-serang'
        ELSE `link`
    END,
    `image` = COALESCE(NULLIF(`image`, ''), 'https://ppid.serangkota.go.id/po-content/uploads/wakil-wali-kota-serang.png'),
    `educationHistory` = 'Universitas Gadjah Mada — S1 Pembangunan Sosial dan Kesejahteraan, FISIPOL (2008–2013)',
    `careerHistory` = CONCAT_WS(CHAR(10),
        'Wakil Wali Kota Serang (2025–2030)', 'Anggota DPRD Kota Serang (2019–2024)',
        'Ketua Banten Bangun Desa (2015–2017)', 'Pernah bekerja di PT Rajawali Nusantara Indonesia (Persero)')
WHERE `kind` = 'pimpinan' AND LOWER(`title`) LIKE '%nur agis aulia%'
  AND (`slug` = 'wakil-wali-kota-serang' OR LOWER(TRIM(`subtitle`)) = 'wakil wali kota serang');
