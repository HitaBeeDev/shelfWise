-- Packstation / Postfiliale delivery and delivery notes (CHECKLIST 25.7, portfolio demo).
-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "delivery_note" VARCHAR(200),
ADD COLUMN     "delivery_point" JSONB;

