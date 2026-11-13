-- CHECKLIST 14.3: an AUTHORIZED order whose capture keeps failing is flagged to the admin
-- before the card authorisation lapses (~7 days). That needs when the card was
-- authorised (updated_at moves with any later change), and when the order was flagged,
-- so it is flagged once.
ALTER TABLE "orders" ADD COLUMN "authorized_at" TIMESTAMPTZ(3);
ALTER TABLE "orders" ADD COLUMN "capture_flagged_at" TIMESTAMPTZ(3);
-- Orders authorised before this column existed: their last change was the authorisation.
UPDATE "orders" SET "authorized_at" = "updated_at" WHERE "status" = 'AUTHORIZED';
