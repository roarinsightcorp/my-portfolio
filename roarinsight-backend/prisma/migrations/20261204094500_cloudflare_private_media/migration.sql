ALTER TABLE "ProductFile"
ADD COLUMN "objectKey" TEXT;

ALTER TABLE "ProductFile"
ALTER COLUMN "url" DROP NOT NULL;

CREATE UNIQUE INDEX "ProductFile_objectKey_key"
ON "ProductFile"("objectKey");

ALTER TABLE "Lesson"
ADD COLUMN "streamVideoUid" TEXT;

CREATE UNIQUE INDEX "Lesson_streamVideoUid_key"
ON "Lesson"("streamVideoUid");
