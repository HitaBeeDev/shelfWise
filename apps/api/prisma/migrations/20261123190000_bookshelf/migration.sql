-- Bookshelf and reading goals (CHECKLIST 25.6). Limits match @shelfwise/shared (bookshelf.ts).

-- CreateEnum
CREATE TYPE "ShelfStatus" AS ENUM ('WANT_TO_READ', 'READING', 'READ');

-- CreateTable
CREATE TABLE "shelf_entries" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "product_id" UUID,
    "work_id" UUID,
    "title" TEXT,
    "author" TEXT,
    "isbn" CHAR(13),
    "pages" SMALLINT,
    "status" "ShelfStatus",
    "owned" BOOLEAN NOT NULL DEFAULT false,
    "started_on" DATE,
    "finished_on" DATE,
    "current_page" SMALLINT,
    "rating" SMALLINT,
    "notes" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "added_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "shelf_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reading_goals" (
    "user_id" UUID NOT NULL,
    "year" SMALLINT NOT NULL,
    "target" SMALLINT NOT NULL,

    CONSTRAINT "reading_goals_pkey" PRIMARY KEY ("user_id","year")
);

-- CreateIndex
CREATE INDEX "shelf_entries_user_id_updated_at_idx" ON "shelf_entries"("user_id", "updated_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "shelf_entries_user_id_work_id_key" ON "shelf_entries"("user_id", "work_id");

-- AddForeignKey
ALTER TABLE "shelf_entries" ADD CONSTRAINT "shelf_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shelf_entries" ADD CONSTRAINT "shelf_entries_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shelf_entries" ADD CONSTRAINT "shelf_entries_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "works"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_goals" ADD CONSTRAINT "reading_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- A shop entry has its edition and work and nothing typed; a book from elsewhere the reverse.
ALTER TABLE "shelf_entries" ADD CONSTRAINT "shelf_entries_kind_check" CHECK (
  ("product_id" IS NOT NULL AND "work_id" IS NOT NULL
    AND "title" IS NULL AND "author" IS NULL AND "isbn" IS NULL AND "pages" IS NULL)
  OR ("product_id" IS NULL AND "work_id" IS NULL
    AND char_length("title") BETWEEN 1 AND 200 AND char_length("author") BETWEEN 1 AND 120)
);
ALTER TABLE "shelf_entries" ADD CONSTRAINT "shelf_entries_values_check" CHECK (
  ("rating" IS NULL OR "rating" BETWEEN 1 AND 5)
  AND ("pages" IS NULL OR "pages" BETWEEN 1 AND 20000)
  AND ("current_page" IS NULL OR "current_page" BETWEEN 0 AND 20000)
  AND ("started_on" IS NULL OR "finished_on" IS NULL OR "started_on" <= "finished_on")
  AND ("notes" IS NULL OR char_length("notes") BETWEEN 1 AND 2000)
  AND cardinality("tags") <= 10
);
ALTER TABLE "reading_goals" ADD CONSTRAINT "reading_goals_target_check"
  CHECK ("target" BETWEEN 1 AND 1000 AND "year" BETWEEN 2000 AND 2100);
