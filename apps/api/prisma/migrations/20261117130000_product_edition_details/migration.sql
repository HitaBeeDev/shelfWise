-- CHECKLIST 25.1 edition details: features, size, weight, reading age. Ranges match the
-- shared Zod schemas (packages/shared, product.ts).
CREATE TYPE "edition_feature" AS ENUM ('illustrated', 'annotated', 'largePrint', 'signed', 'collectors', 'anniversary', 'movieTieIn');

ALTER TABLE "products"
  ADD COLUMN "edition_features" "edition_feature"[] NOT NULL DEFAULT ARRAY[]::"edition_feature"[],
  ADD COLUMN "height_mm" SMALLINT,
  ADD COLUMN "width_mm" SMALLINT,
  ADD COLUMN "depth_mm" SMALLINT,
  ADD COLUMN "weight_grams" INTEGER,
  ADD COLUMN "reading_age_min" SMALLINT;

-- All three sizes or none, each in a book's range (IS NOT NULL spelled out: a NULL CHECK passes).
ALTER TABLE "products" ADD CONSTRAINT "products_dimensions_check" CHECK (
  ("height_mm" IS NULL AND "width_mm" IS NULL AND "depth_mm" IS NULL)
  OR ("height_mm" IS NOT NULL AND "width_mm" IS NOT NULL AND "depth_mm" IS NOT NULL
      AND "height_mm" BETWEEN 50 AND 600 AND "width_mm" BETWEEN 30 AND 450 AND "depth_mm" BETWEEN 1 AND 150)
);
ALTER TABLE "products" ADD CONSTRAINT "products_weight_grams_check"
  CHECK ("weight_grams" IS NULL OR "weight_grams" BETWEEN 10 AND 10000);
ALTER TABLE "products" ADD CONSTRAINT "products_reading_age_min_check"
  CHECK ("reading_age_min" IS NULL OR "reading_age_min" BETWEEN 0 AND 18);
