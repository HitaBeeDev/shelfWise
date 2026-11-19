-- CHECKLIST 25.2: personal sections on the homepage. Book series (hand-checked, see
-- prisma/seed/series.ts) for "next in a series you own", and the genres a customer
-- picked in Settings for "picked for you". A work is in a series with a number, or in
-- none: both columns set or both null, and numbers start at 1.
-- AlterTable
ALTER TABLE "works" ADD COLUMN     "series_id" UUID,
ADD COLUMN     "series_position" SMALLINT;

-- CreateTable
CREATE TABLE "series" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "series_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_interests" (
    "user_id" UUID NOT NULL,
    "genre_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_interests_pkey" PRIMARY KEY ("user_id","genre_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "series_slug_key" ON "series"("slug");

-- CreateIndex
CREATE INDEX "user_interests_genre_id_idx" ON "user_interests"("genre_id");

-- CreateIndex
CREATE UNIQUE INDEX "works_series_id_series_position_key" ON "works"("series_id", "series_position");

-- AddForeignKey
ALTER TABLE "works" ADD CONSTRAINT "works_series_id_fkey" FOREIGN KEY ("series_id") REFERENCES "series"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_interests" ADD CONSTRAINT "user_interests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_interests" ADD CONSTRAINT "user_interests_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genres"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- A work is in a series with a number, or in none.
ALTER TABLE "works" ADD CONSTRAINT "works_series_both_or_none"
  CHECK (("series_id" IS NULL) = ("series_position" IS NULL));
ALTER TABLE "works" ADD CONSTRAINT "works_series_position_positive"
  CHECK ("series_position" IS NULL OR "series_position" >= 1);
