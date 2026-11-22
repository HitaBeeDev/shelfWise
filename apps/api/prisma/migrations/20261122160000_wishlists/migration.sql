-- Several named wishlists per account, notes, sharing by link (CHECKLIST 25.6).

-- CreateTable
CREATE TABLE "wishlists" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "share_token" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wishlists_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "wishlists_share_token_key" ON "wishlists"("share_token");

-- CreateIndex
CREATE INDEX "wishlists_user_id_created_at_idx" ON "wishlists"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- One main list per account (Prisma can't express a partial unique index).
CREATE UNIQUE INDEX "wishlists_one_default_per_user" ON "wishlists"("user_id") WHERE "is_default";

-- Every account with saved books gets its main list, and the books move onto it.
INSERT INTO "wishlists" ("id", "user_id", "name", "is_default", "updated_at")
SELECT gen_random_uuid(), "user_id", 'Wishlist', true, CURRENT_TIMESTAMP
FROM (SELECT DISTINCT "user_id" FROM "wishlist_items") AS readers;

ALTER TABLE "wishlist_items" ADD COLUMN "wishlist_id" UUID;
ALTER TABLE "wishlist_items" ADD COLUMN "note" TEXT;
UPDATE "wishlist_items" AS i SET "wishlist_id" = w."id"
FROM "wishlists" AS w WHERE w."user_id" = i."user_id" AND w."is_default";
ALTER TABLE "wishlist_items" ALTER COLUMN "wishlist_id" SET NOT NULL;

ALTER TABLE "wishlist_items" DROP CONSTRAINT "wishlist_items_pkey";
ALTER TABLE "wishlist_items" DROP CONSTRAINT "wishlist_items_user_id_fkey";
DROP INDEX "wishlist_items_user_id_added_at_idx";
ALTER TABLE "wishlist_items" DROP COLUMN "user_id";

ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_pkey" PRIMARY KEY ("wishlist_id", "product_id");

-- CreateIndex
CREATE INDEX "wishlist_items_wishlist_id_added_at_idx" ON "wishlist_items"("wishlist_id", "added_at" DESC);

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_wishlist_id_fkey" FOREIGN KEY ("wishlist_id") REFERENCES "wishlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
