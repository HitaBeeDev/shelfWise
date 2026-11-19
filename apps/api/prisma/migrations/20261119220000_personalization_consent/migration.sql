-- CHECKLIST 25.2: consent to personalised suggestions (null = off, the default).
-- AlterTable
ALTER TABLE "users" ADD COLUMN     "personalized_at" TIMESTAMPTZ(3);

