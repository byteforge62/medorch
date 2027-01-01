-- CreateEnum
CREATE TYPE "ConsultancyMode" AS ENUM ('ONLINE', 'OFFLINE');

-- AlterTable
ALTER TABLE "OnlineConsultancy"
ADD COLUMN "mode" "ConsultancyMode" NOT NULL DEFAULT 'ONLINE';
