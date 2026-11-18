-- CHECKLIST 25.1: "Out of print" vs "Temporarily unavailable" on the book page. Set by
-- staff in the admin book form; no data source says it reliably.
ALTER TABLE "products" ADD COLUMN "out_of_print" BOOLEAN NOT NULL DEFAULT false;
