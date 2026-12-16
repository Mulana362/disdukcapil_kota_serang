ALTER TABLE `content_entries`
    ADD COLUMN `agendaCategory` VARCHAR(255) NULL,
    ADD COLUMN `agendaOrganizer` VARCHAR(255) NULL,
    ADD COLUMN `agendaAudience` LONGTEXT NULL;
