-- AlterTable
ALTER TABLE "transfer_payments" ADD COLUMN "created_by_id" BIGINT,
ADD COLUMN "deleted_at" TIMESTAMPTZ,
ADD COLUMN "deleted_by_id" BIGINT,
ADD COLUMN "deleted_comment" TEXT;

-- CreateIndex
CREATE INDEX "transfer_payments_payment_details_id_deleted_at_idx" ON "transfer_payments"("payment_details_id", "deleted_at");

-- AddForeignKey
ALTER TABLE "transfer_payments" ADD CONSTRAINT "transfer_payments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfer_payments" ADD CONSTRAINT "transfer_payments_deleted_by_id_fkey" FOREIGN KEY ("deleted_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
