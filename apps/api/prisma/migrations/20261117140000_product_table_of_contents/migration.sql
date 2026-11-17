-- CHECKLIST 25.1: the edition's table of contents, where Open Library has one.
-- [{ level, label, title, page }], validated by tableOfContentsSchema on the way in
-- (seed) and out (API); [] when there is none.
ALTER TABLE "products" ADD COLUMN "table_of_contents" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "products" ADD CONSTRAINT "products_table_of_contents_check"
  CHECK (jsonb_typeof("table_of_contents") = 'array');
