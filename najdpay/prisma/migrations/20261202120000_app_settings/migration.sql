CREATE TABLE "AppSettings" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "demoMode" BOOLEAN,
    "otpMethod" TEXT,
    "remindersOn" BOOLEAN NOT NULL DEFAULT true,
    "remindDays" INTEGER NOT NULL DEFAULT 2,
    "remindCups" INTEGER NOT NULL DEFAULT 2,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AppSettings_pkey" PRIMARY KEY ("id")
);
