-- Restock and list-price emails for wishlist books (CHECKLIST 25.6).
ALTER TABLE "wishlists" ADD COLUMN "notify" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "wishlist_items" ADD COLUMN "awaiting_restock" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "wishlist_items" ADD COLUMN "last_price_cents" INTEGER;
-- Entries saved before this start from today's price.
UPDATE "wishlist_items" AS i SET "last_price_cents" = p."price_cents"
FROM "products" AS p WHERE p."id" = i."product_id";
