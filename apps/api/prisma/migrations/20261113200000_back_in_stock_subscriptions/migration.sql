-- CHECKLIST 15: "email me when this book is back in stock", for signed-in customers.
-- One per user and book; deleted when the notice is sent (one-off), cancelled, or with
-- the account or the book (cascade).
CREATE TABLE "back_in_stock_subscriptions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "back_in_stock_subscriptions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "back_in_stock_subscriptions_user_id_product_id_key"
  ON "back_in_stock_subscriptions"("user_id", "product_id");
CREATE INDEX "back_in_stock_subscriptions_product_id_idx"
  ON "back_in_stock_subscriptions"("product_id");
ALTER TABLE "back_in_stock_subscriptions" ADD CONSTRAINT "back_in_stock_subscriptions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "back_in_stock_subscriptions" ADD CONSTRAINT "back_in_stock_subscriptions_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
