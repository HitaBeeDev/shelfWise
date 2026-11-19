-- CHECKLIST 25.2: curated collections for the homepage (staff picks, book club, seasonal).
-- Lengths match @shelfwise/shared (title 120, slug 80, description 300, note 200); the
-- date window can't end before it starts.
-- CreateEnum
CREATE TYPE "collection_kind" AS ENUM ('STAFF_PICKS', 'BOOK_CLUB', 'SEASONAL');

-- CreateTable
CREATE TABLE "collections" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "collection_kind" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "starts_on" DATE,
    "ends_on" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_items" (
    "collection_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "note" TEXT,

    CONSTRAINT "collection_items_pkey" PRIMARY KEY ("collection_id","product_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");

-- CreateIndex
CREATE INDEX "collection_items_product_id_idx" ON "collection_items"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "collection_items_collection_id_position_key" ON "collection_items"("collection_id", "position");

-- AddForeignKey
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "collections" ADD CONSTRAINT "collections_check" CHECK (
  char_length("title") BETWEEN 1 AND 120
  AND "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length("slug") <= 80
  AND ("description" IS NULL OR char_length("description") BETWEEN 1 AND 300)
  AND ("starts_on" IS NULL OR "ends_on" IS NULL OR "starts_on" <= "ends_on")
);
ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_check" CHECK (
  "position" >= 0
  AND ("note" IS NULL OR char_length("note") BETWEEN 1 AND 200)
);
