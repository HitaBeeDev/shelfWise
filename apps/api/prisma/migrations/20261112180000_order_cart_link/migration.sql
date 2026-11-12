-- After payment only the purchased items leave the cart (CHECKLIST 13): an order
-- remembers the cart it was placed from (a guest's payment webhook has no cookie) and
-- when its items were removed (a webhook delivered twice must not remove twice).
ALTER TABLE "orders" ADD COLUMN "cart_id" UUID;
ALTER TABLE "orders" ADD COLUMN "cart_items_removed_at" TIMESTAMPTZ(3);
CREATE INDEX "orders_cart_id_idx" ON "orders"("cart_id");
ALTER TABLE "orders" ADD CONSTRAINT "orders_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
