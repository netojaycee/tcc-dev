-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "externalId" TEXT,
ADD COLUMN     "isIgnored" BOOLEAN,
ADD COLUMN     "syncedCount" INTEGER,
ADD COLUMN     "thumbnailUrl" TEXT,
ADD COLUMN     "variantCount" INTEGER;
