-- CHECKLIST 14.4: every order status change, written with the change itself
-- (transitionOrder), so the order page's timeline shows when each step happened.
CREATE TABLE "order_status_events" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "status" "order_status" NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "order_status_events_order_id_at_idx" ON "order_status_events"("order_id", "at");
ALTER TABLE "order_status_events" ADD CONSTRAINT "order_status_events_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
