-- CHECKLIST 14.4: the carrier's tracking number, set by the admin's "ship" action. Only an
-- order that was shipped has one (it stays if the order is refunded afterwards).
ALTER TABLE "orders" ADD COLUMN "tracking_number" VARCHAR(64);
ALTER TABLE "orders" ADD CONSTRAINT "orders_tracking_number_check"
  CHECK ("tracking_number" IS NULL OR "status" IN ('SHIPPED', 'DELIVERED', 'REFUNDED'));
