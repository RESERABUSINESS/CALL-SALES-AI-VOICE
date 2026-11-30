-- AlterTable
ALTER TABLE "Cafe" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "paymentAccount" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'pending';

-- المقاهي الموجودة قبل نظام الاعتماد تبقى معتمدة
UPDATE "Cafe" SET "status" = 'approved', "approvedAt" = NOW();
