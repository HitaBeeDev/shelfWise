-- Cart line warnings (CHECKLIST 13 endpoints): the price the shopper last saw, for
-- PRICE_CHANGED, and whether a read lowered the quantity to the stock left, for
-- QUANTITY_REDUCED. Neither is used to charge anything.
ALTER TABLE "cart_items" ADD COLUMN "seen_price_cents" INTEGER;
ALTER TABLE "cart_items" ADD COLUMN "quantity_reduced" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_seen_price_cents_check" CHECK ("seen_price_cents" > 0);
