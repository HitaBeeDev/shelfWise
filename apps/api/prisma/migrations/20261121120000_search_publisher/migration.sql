-- Publisher in the full-text search document (CHECKLIST 25.3, "search by publisher").
--
-- Hand-written: search_vector is a STORED generated column (see
-- 20261103133202_product_search_vector), and Postgres can't change a generation
-- expression in place, so the column and its GIN index are dropped and added again.
-- Postgres recomputes the column for every row on ADD COLUMN.
--
-- Weights: A = title + author names, B = tags (subjects), C = description,
-- D = publisher (the lowest: "Diogenes" should find Diogenes books, but a book about
-- penguins is a better answer to "penguin" than every Penguin paperback).
DROP INDEX "products_search_vector_idx";
ALTER TABLE "products" DROP COLUMN "search_vector";

ALTER TABLE "products" ADD COLUMN "search_vector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('simple'::regconfig, coalesce("title", '') || ' ' || coalesce("author_names", '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce("shelfwise_text_array_to_string"("tags"), '')), 'B') ||
    setweight(to_tsvector('simple'::regconfig, coalesce("description", '')), 'C') ||
    setweight(to_tsvector('simple'::regconfig, coalesce("publisher", '')), 'D')
  ) STORED;

CREATE INDEX "products_search_vector_idx" ON "products" USING GIN ("search_vector");
