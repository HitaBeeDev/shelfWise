-- CHECKLIST 25.1 "Read a sample": where a shopper can read the edition on the Internet
-- Archive (from Open Library's preview data). Both set or both null; https archive.org only.
CREATE TYPE "read_online_access" AS ENUM ('full', 'borrow');

ALTER TABLE "products" ADD COLUMN "read_online_access" "read_online_access",
ADD COLUMN "read_online_url" TEXT;

ALTER TABLE "products" ADD CONSTRAINT "products_read_online_check" CHECK (
  ("read_online_access" IS NULL AND "read_online_url" IS NULL)
  -- IS NOT NULL spelled out: NULL LIKE '…' is NULL, and a CHECK that is NULL passes.
  OR ("read_online_access" IS NOT NULL AND "read_online_url" IS NOT NULL
      AND "read_online_url" LIKE 'https://archive.org/details/%')
);
