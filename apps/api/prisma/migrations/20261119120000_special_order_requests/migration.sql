-- CHECKLIST 25.1: special orders, a signed-in customer's request for a book that isn't in
-- the catalog. Lengths match @shelfwise/shared (title 300, author 200, notes 500); a book
-- is linked only to an AVAILABLE answer, and an answer has its time.
-- CreateEnum
CREATE TYPE "special_order_status" AS ENUM ('OPEN', 'AVAILABLE', 'UNAVAILABLE');

-- CreateTable
CREATE TABLE "special_order_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT,
    "isbn" CHAR(13),
    "format" "book_format",
    "note" TEXT,
    "status" "special_order_status" NOT NULL DEFAULT 'OPEN',
    "staff_note" TEXT,
    "product_id" UUID,
    "answered_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "special_order_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "special_order_requests_user_id_created_at_idx" ON "special_order_requests"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "special_order_requests_status_created_at_idx" ON "special_order_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "special_order_requests_product_id_idx" ON "special_order_requests"("product_id");

-- AddForeignKey
ALTER TABLE "special_order_requests" ADD CONSTRAINT "special_order_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "special_order_requests" ADD CONSTRAINT "special_order_requests_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "special_order_requests" ADD CONSTRAINT "special_order_requests_text_check" CHECK (
  char_length("title") BETWEEN 1 AND 300
  AND ("author" IS NULL OR char_length("author") BETWEEN 1 AND 200)
  AND ("note" IS NULL OR char_length("note") BETWEEN 1 AND 500)
  AND ("staff_note" IS NULL OR char_length("staff_note") BETWEEN 1 AND 500)
  AND ("isbn" IS NULL OR "isbn" ~ '^97[89][0-9]{10}$')
);
ALTER TABLE "special_order_requests" ADD CONSTRAINT "special_order_requests_answer_check" CHECK (
  ("product_id" IS NULL OR "status" = 'AVAILABLE')
  AND (("status" = 'OPEN') = ("answered_at" IS NULL))
);
