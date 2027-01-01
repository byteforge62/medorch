-- CreateTable
CREATE TABLE "ConsultancyMessage" (
    "id" TEXT NOT NULL,
    "consultancyId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "senderRole" "UserRole" NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConsultancyMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ConsultancyMessage_consultancyId_createdAt_idx" ON "ConsultancyMessage"("consultancyId", "createdAt");

-- CreateIndex
CREATE INDEX "ConsultancyMessage_senderId_idx" ON "ConsultancyMessage"("senderId");

-- AddForeignKey
ALTER TABLE "ConsultancyMessage" ADD CONSTRAINT "ConsultancyMessage_consultancyId_fkey" FOREIGN KEY ("consultancyId") REFERENCES "OnlineConsultancy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsultancyMessage" ADD CONSTRAINT "ConsultancyMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
