-- Migrasikan seluruh akun SUPER_ADMIN yang sudah ada menjadi ADMIN tanpa menghapus akun atau sesi
UPDATE `users`
SET `role` = 'ADMIN',
    `name` = CASE
      WHEN `name` = 'Super Admin Disdukcapil' THEN 'Admin Disdukcapil'
      ELSE `name`
    END
WHERE `role` = 'SUPER_ADMIN';

-- Perbarui definisi kolom enum role menjadi hanya ADMIN dan EDITOR
ALTER TABLE `users`
    MODIFY COLUMN `role` ENUM('ADMIN', 'EDITOR') NOT NULL DEFAULT 'EDITOR';
