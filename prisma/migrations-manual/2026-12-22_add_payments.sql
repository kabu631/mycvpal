-- Adds the Payment table used for Pro passes paid in NPR (Khalti / eSewa).
-- Apply with:  npx prisma db push      (recommended)
-- or run this SQL directly against the MySQL database.
-- Until this table exists, Khalti/eSewa checkout returns a clear error and
-- everything else (including Stripe) keeps working.
-- Note: if your user table is named `user` (lowercase), change `User` in the
-- FOREIGN KEY line below to `user`. `prisma db push` handles this for you.
CREATE TABLE IF NOT EXISTS `Payment` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `provider` VARCHAR(191) NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'initiated',
  `amount` INTEGER NOT NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'NPR',
  `months` INTEGER NOT NULL,
  `providerRef` VARCHAR(191) NULL,
  `transactionId` VARCHAR(191) NULL,
  `startsAt` DATETIME(3) NULL,
  `expiresAt` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  INDEX `Payment_userId_status_idx`(`userId`, `status`),
  INDEX `Payment_providerRef_idx`(`providerRef`),
  PRIMARY KEY (`id`),
  CONSTRAINT `Payment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
