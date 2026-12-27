-- Adds the CvDocument table used by the CV builder's "Save to my account".
-- Apply with:  npx prisma db push      (recommended)
-- or run this SQL directly against the MySQL database.
-- Note: some MySQL exports use lowercase table names (`user`).
-- If your server is case-sensitive and the user table is named `user`, change
-- `User` in the FOREIGN KEY line below to `user`. `prisma db push` handles this for you.
CREATE TABLE IF NOT EXISTS `CvDocument` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `title` VARCHAR(191) NOT NULL DEFAULT 'My CV',
  `template` VARCHAR(191) NOT NULL DEFAULT 'classic',
  `data` JSON NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  INDEX `CvDocument_userId_idx`(`userId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `CvDocument_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
