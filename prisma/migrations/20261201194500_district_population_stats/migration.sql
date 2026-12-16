CREATE TABLE IF NOT EXISTS `district_stats` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(20) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `maleCount` INTEGER NOT NULL DEFAULT 0,
    `femaleCount` INTEGER NOT NULL DEFAULT 0,
    `population` INTEGER NOT NULL DEFAULT 0,
    `familyHeads` INTEGER NOT NULL DEFAULT 0,
    `subdistricts` TEXT NOT NULL,
    `periodLabel` VARCHAR(120) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `district_stats_code_key`(`code`),
    UNIQUE INDEX `district_stats_slug_key`(`slug`),
    INDEX `district_stats_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
