-- CHECKLIST 18: admin order list (all orders, newest first) and the dashboard's date windows.
-- CreateIndex
CREATE INDEX "orders_created_at_id_idx" ON "orders"("created_at" DESC, "id" DESC);
