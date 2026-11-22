-- Following authors (CHECKLIST 25.5).

-- CreateTable
CREATE TABLE "author_follows" (
    "user_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "author_follows_pkey" PRIMARY KEY ("user_id","author_id")
);

-- CreateIndex
CREATE INDEX "author_follows_user_id_created_at_idx" ON "author_follows"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "author_follows_author_id_idx" ON "author_follows"("author_id");

-- AddForeignKey
ALTER TABLE "author_follows" ADD CONSTRAINT "author_follows_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "author_follows" ADD CONSTRAINT "author_follows_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "authors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable: when followers were told about an edition. Every book already in the shop
-- counts as announced, so following starts with the next new book, not the whole catalog.
ALTER TABLE "products" ADD COLUMN "announced_at" TIMESTAMPTZ(3);
UPDATE "products" SET "announced_at" = "created_at";
