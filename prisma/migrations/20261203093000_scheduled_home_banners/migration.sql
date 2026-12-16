ALTER TABLE `content_entries`
    ADD COLUMN `bannerCategory` VARCHAR(24) NULL,
    ADD COLUMN `bannerStartsAt` DATETIME(3) NULL,
    ADD COLUMN `bannerEndsAt` DATETIME(3) NULL,
    ADD INDEX `content_entries_kind_status_showOnHomepage_bannerEndsAt_idx` (`kind`, `status`, `showOnHomepage`, `bannerEndsAt`);
