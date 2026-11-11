-- Per-book low-stock threshold for the admin inventory and the low-stock alert.
ALTER TABLE "products" ADD COLUMN "low_stock_threshold" SMALLINT NOT NULL DEFAULT 5;
ALTER TABLE "products" ADD CONSTRAINT "products_low_stock_threshold_check" CHECK ("low_stock_threshold" >= 0);
