-- Why an order was cancelled (CHECKLIST 14.2: out of stock at authorisation). The
-- contract's Order.cancelReason; only a CANCELLED order has one.
CREATE TYPE "cancel_reason" AS ENUM ('OUT_OF_STOCK', 'PAYMENT_FAILED', 'CUSTOMER_REQUEST', 'ADMIN');
ALTER TABLE "orders" ADD COLUMN "cancel_reason" "cancel_reason";
ALTER TABLE "orders" ADD CONSTRAINT "orders_cancel_reason_check"
  CHECK ("cancel_reason" IS NULL OR "status" = 'CANCELLED');
