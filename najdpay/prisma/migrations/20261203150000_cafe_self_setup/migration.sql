ALTER TABLE "Cafe" ADD COLUMN "paymentProvider" TEXT;
ALTER TABLE "Cafe" ADD COLUMN "mapsUrl" TEXT;
ALTER TABLE "Cafe" ADD COLUMN "lat" DOUBLE PRECISION;
ALTER TABLE "Cafe" ADD COLUMN "lng" DOUBLE PRECISION;
ALTER TABLE "Staff" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;
-- المقاهي اللي ربطها المشرف من قبل كانت على ستريم باي
UPDATE "Cafe" SET "paymentProvider" = 'streampay' WHERE "paymentKeyEnc" IS NOT NULL;
