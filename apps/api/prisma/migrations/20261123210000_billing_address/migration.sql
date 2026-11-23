-- Separate billing address on orders (CHECKLIST 25.7); null: bill to the shipping address.
-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "billing_address" JSONB;

