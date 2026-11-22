-- Save a title in any format instead of one edition (CHECKLIST 25.6).
ALTER TABLE "wishlist_items" ADD COLUMN "any_format" BOOLEAN NOT NULL DEFAULT false;
