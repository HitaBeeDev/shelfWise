-- Series pages (CHECKLIST 25.5): reading order, box sets and companion books.

ALTER TABLE "works" ADD COLUMN "series_reading_position" SMALLINT;
ALTER TABLE "works" ADD COLUMN "series_covers" SMALLINT[] NOT NULL DEFAULT ARRAY[]::SMALLINT[];

-- A work in a series is a volume (a number), a box set (the numbers it holds) or a
-- companion book (neither); outside a series it has none of them.
ALTER TABLE "works" DROP CONSTRAINT "works_series_both_or_none";
ALTER TABLE "works" ADD CONSTRAINT "works_series_position_needs_series"
  CHECK ("series_position" IS NULL OR "series_id" IS NOT NULL);
ALTER TABLE "works" ADD CONSTRAINT "works_series_covers_box_set"
  CHECK (cardinality("series_covers") = 0
    OR ("series_id" IS NOT NULL AND "series_position" IS NULL
        AND 1 <= ALL ("series_covers")));
ALTER TABLE "works" ADD CONSTRAINT "works_series_reading_position_volume"
  CHECK ("series_reading_position" IS NULL
    OR ("series_position" IS NOT NULL AND "series_reading_position" >= 1));
