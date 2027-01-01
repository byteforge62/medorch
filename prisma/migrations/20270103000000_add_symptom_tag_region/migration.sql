-- AlterTable
ALTER TABLE "SymptomTag" ADD COLUMN "regionSlug" TEXT NOT NULL DEFAULT '';

-- DropIndex
DROP INDEX "SymptomTag_keyword_bodyArea_key";

-- CreateIndex
CREATE UNIQUE INDEX "SymptomTag_regionSlug_keyword_key" ON "SymptomTag"("regionSlug", "keyword");

-- CreateIndex
CREATE INDEX "SymptomTag_regionSlug_idx" ON "SymptomTag"("regionSlug");
