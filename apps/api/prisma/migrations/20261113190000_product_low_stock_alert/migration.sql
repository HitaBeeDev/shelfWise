-- CHECKLIST 15: one low-stock alert per crossing. Set when stock fell to the book's
-- threshold and the admin was alerted; cleared when stock is above it again, which
-- arms the next alert.
ALTER TABLE "products" ADD COLUMN "low_stock_alerted_at" TIMESTAMPTZ(3);
-- Baseline: books already at or below their threshold count as alerted (the admin
-- inventory flags them already), so the first sweep doesn't send one email per book.
UPDATE "products" SET "low_stock_alerted_at" = now() WHERE "stock" <= "low_stock_threshold";
