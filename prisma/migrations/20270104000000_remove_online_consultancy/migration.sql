-- DropForeignKey
ALTER TABLE "ConsultancyMessage" DROP CONSTRAINT "ConsultancyMessage_consultancyId_fkey";

-- DropForeignKey
ALTER TABLE "ConsultancyMessage" DROP CONSTRAINT "ConsultancyMessage_senderId_fkey";

-- DropForeignKey
ALTER TABLE "OnlineConsultancy" DROP CONSTRAINT "OnlineConsultancy_doctorId_fkey";

-- DropForeignKey
ALTER TABLE "OnlineConsultancy" DROP CONSTRAINT "OnlineConsultancy_patientId_fkey";

-- DropForeignKey
ALTER TABLE "Prescription" DROP CONSTRAINT "Prescription_consultancyId_fkey";

-- DropIndex
DROP INDEX "Prescription_consultancyId_idx";

-- AlterTable
ALTER TABLE "DoctorProfile" DROP COLUMN "onlineConsultancyAvailable";

-- AlterTable
ALTER TABLE "Prescription" DROP COLUMN "consultancyId";

-- DropTable
DROP TABLE "ConsultancyMessage";

-- DropTable
DROP TABLE "OnlineConsultancy";

-- DropEnum
DROP TYPE "ConsultancyMode";

-- DropEnum
DROP TYPE "ConsultancyStatus";

