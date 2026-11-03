-- CHECK constraints (CHECKLIST 7.2). Hand-written: Prisma can't express CHECK
-- constraints, and it ignores them when diffing, so it never generates a DROP for them.
-- They are the last line of defence; the API validates the same rules first and
-- returns friendly errors. Names follow Postgres' default <table>_<column>_check style.

-- Catalog: stock can't go negative (the conditional stock decrement relies on it),
-- prices are never negative, every book has pages.
ALTER TABLE "products" ADD CONSTRAINT "products_stock_check" CHECK ("stock" >= 0);
ALTER TABLE "products" ADD CONSTRAINT "products_price_cents_check" CHECK ("price_cents" >= 0);
ALTER TABLE "products" ADD CONSTRAINT "products_pages_check" CHECK ("pages" > 0);

-- Promised by schema comments on CartItem, Cart and Review.
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_quantity_check" CHECK ("quantity" > 0);
-- A cart belongs to a user OR a guest token, never both and never neither.
ALTER TABLE "carts" ADD CONSTRAINT "carts_owner_check"
  CHECK (("user_id" IS NULL) <> ("guest_token_hash" IS NULL));
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_check" CHECK ("rating" BETWEEN 1 AND 5);
