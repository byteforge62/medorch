-- CreateEnum
CREATE TYPE "ConfirmationStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED');

-- CreateTable
CREATE TABLE "ScheduleConfirmation" (
    "id" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "ConfirmationStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "respondedAt" TIMESTAMP(3),
    "remindedAt" TIMESTAMP(3),
    "lastActionAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScheduleConfirmation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleConfirmation_scheduleId_userId_key" ON "ScheduleConfirmation"("scheduleId", "userId");

-- CreateIndex
CREATE INDEX "ScheduleConfirmation_scheduleId_idx" ON "ScheduleConfirmation"("scheduleId");

-- CreateIndex
CREATE INDEX "ScheduleConfirmation_userId_status_idx" ON "ScheduleConfirmation"("userId", "status");

-- AddForeignKey
ALTER TABLE "ScheduleConfirmation" ADD CONSTRAINT "ScheduleConfirmation_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "Schedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleConfirmation" ADD CONSTRAINT "ScheduleConfirmation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
