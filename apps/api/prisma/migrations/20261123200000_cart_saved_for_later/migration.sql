-- "Save for later" in the cart (CHECKLIST 25.7): a saved line stays on the cart, out of it.
-- AlterTable
ALTER TABLE "cart_items" ADD COLUMN     "saved_at" TIMESTAMPTZ(3);

