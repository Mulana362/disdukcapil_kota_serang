ALTER TABLE `surveys`
    ADD COLUMN `voteKey` VARCHAR(64) NULL,
    ADD COLUMN `email` VARCHAR(191) NULL,
    ADD COLUMN `name` VARCHAR(120) NULL,
    ADD COLUMN `service` VARCHAR(120) NULL,
    ADD COLUMN `comment` VARCHAR(300) NULL,
    ADD COLUMN `emailVerifiedAt` DATETIME(3) NULL,
    ADD UNIQUE INDEX `surveys_voteKey_key` (`voteKey`),
    ADD INDEX `surveys_emailVerifiedAt_createdAt_idx` (`emailVerifiedAt`, `createdAt`);

CREATE TABLE `survey_verifications` (
    `tokenHash` VARCHAR(64) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `codeHash` VARCHAR(64) NOT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `sentAt` DATETIME(3) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    UNIQUE INDEX `survey_verifications_email_key` (`email`),
    INDEX `survey_verifications_expiresAt_idx` (`expiresAt`),
    PRIMARY KEY (`tokenHash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `survey_sessions` (
    `tokenHash` VARCHAR(64) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `verifiedAt` DATETIME(3) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    INDEX `survey_sessions_expiresAt_idx` (`expiresAt`),
    PRIMARY KEY (`tokenHash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
