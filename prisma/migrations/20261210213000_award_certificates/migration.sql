CREATE TABLE `award_certificates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `scope` ENUM('OPD', 'WALI_KOTA', 'WAKIL_WALI_KOTA') NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `issuer` VARCHAR(255) NOT NULL,
    `year` INTEGER NOT NULL,
    `description` LONGTEXT NULL,
    `image` VARCHAR(500) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 1,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `award_certificates_scope_status_sortOrder_year_idx`(`scope`, `status`, `sortOrder`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
