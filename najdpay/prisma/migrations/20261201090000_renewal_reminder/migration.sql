-- وقت إرسال تذكير التجديد
ALTER TABLE "Subscription" ADD COLUMN "reminderSentAt" TIMESTAMP(3);
