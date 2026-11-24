-- Orders after checkout: cancelled lines, shipments + tracking, returns, support (CHECKLIST 25.9, demo).

-- CreateTable
CREATE TABLE "order_line_cancellations" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "product_id" UUID,
    "title" TEXT NOT NULL,
    "quantity" SMALLINT NOT NULL,
    "line_total_cents" INTEGER NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_line_cancellations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipments" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "carrier" VARCHAR(40) NOT NULL DEFAULT 'DHL (demo)',
    "tracking_number" VARCHAR(64) NOT NULL,
    "shipped_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "delivered_at" TIMESTAMPTZ(3),
    "items" JSONB NOT NULL,

    CONSTRAINT "shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_events" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "kind" VARCHAR(20) NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL,
    "location" TEXT NOT NULL,
    "detail" TEXT,

    CONSTRAINT "shipment_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "return_requests" (
    "id" UUID NOT NULL,
    "number" VARCHAR(20) NOT NULL,
    "order_id" UUID NOT NULL,
    "user_id" UUID,
    "status" VARCHAR(20) NOT NULL DEFAULT 'REQUESTED',
    "reason" VARCHAR(20) NOT NULL,
    "resolution" VARCHAR(12) NOT NULL,
    "description" VARCHAR(1000),
    "items" JSONB NOT NULL,
    "refund_cents" INTEGER NOT NULL,
    "photos" JSONB NOT NULL DEFAULT '[]',
    "history" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "return_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_requests" (
    "id" UUID NOT NULL,
    "number" VARCHAR(20) NOT NULL,
    "user_id" UUID,
    "email" TEXT NOT NULL,
    "name" VARCHAR(100),
    "topic" VARCHAR(20) NOT NULL,
    "order_id" UUID,
    "message" VARCHAR(4000) NOT NULL,
    "attachments" JSONB NOT NULL DEFAULT '[]',
    "status" VARCHAR(10) NOT NULL DEFAULT 'OPEN',
    "answer" VARCHAR(4000),
    "answered_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_line_cancellations_order_id_idx" ON "order_line_cancellations"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "shipments_tracking_number_key" ON "shipments"("tracking_number");

-- CreateIndex
CREATE INDEX "shipments_order_id_idx" ON "shipments"("order_id");

-- CreateIndex
CREATE INDEX "shipments_delivered_at_idx" ON "shipments"("delivered_at");

-- CreateIndex
CREATE UNIQUE INDEX "shipment_events_shipment_id_kind_at_key" ON "shipment_events"("shipment_id", "kind", "at");

-- CreateIndex
CREATE UNIQUE INDEX "return_requests_number_key" ON "return_requests"("number");

-- CreateIndex
CREATE INDEX "return_requests_order_id_idx" ON "return_requests"("order_id");

-- CreateIndex
CREATE INDEX "return_requests_status_created_at_idx" ON "return_requests"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "support_requests_number_key" ON "support_requests"("number");

-- CreateIndex
CREATE INDEX "support_requests_user_id_created_at_idx" ON "support_requests"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "support_requests_status_created_at_idx" ON "support_requests"("status", "created_at");

-- AddForeignKey
ALTER TABLE "order_line_cancellations" ADD CONSTRAINT "order_line_cancellations_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_events" ADD CONSTRAINT "shipment_events_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "return_requests" ADD CONSTRAINT "return_requests_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "return_requests" ADD CONSTRAINT "return_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Closed sets, kept in the database too.
ALTER TABLE "return_requests" ADD CONSTRAINT "return_requests_status_check"
  CHECK ("status" IN ('REQUESTED', 'APPROVED', 'RECEIVED', 'REFUND_STARTED', 'REFUNDED', 'REPLACEMENT_SENT', 'REJECTED'));
ALTER TABLE "return_requests" ADD CONSTRAINT "return_requests_refund_check" CHECK ("refund_cents" >= 0);
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_status_check"
  CHECK ("status" IN ('OPEN', 'ANSWERED', 'CLOSED'));
ALTER TABLE "order_line_cancellations" ADD CONSTRAINT "order_line_cancellations_quantity_check"
  CHECK ("quantity" > 0);
