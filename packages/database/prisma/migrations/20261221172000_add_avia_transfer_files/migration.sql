-- CreateTable
CREATE TABLE "avia_transfer_files" (
    "id" BIGSERIAL NOT NULL,
    "avia_transfer_id" BIGINT NOT NULL,
    "storage_path" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "avia_transfer_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "avia_transfer_files_avia_transfer_id_idx" ON "avia_transfer_files"("avia_transfer_id");

-- AddForeignKey
ALTER TABLE "avia_transfer_files" ADD CONSTRAINT "avia_transfer_files_avia_transfer_id_fkey" FOREIGN KEY ("avia_transfer_id") REFERENCES "avia_transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
