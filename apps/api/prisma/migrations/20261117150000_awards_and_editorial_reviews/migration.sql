-- CHECKLIST 25.1: a work's awards and nominations (Wikidata), and an edition's
-- editorial review quotes (entered by staff). Lists validated by awardsSchema /
-- editorialReviewsSchema on the way in and out; [] when there are none.
ALTER TABLE "works" ADD COLUMN "awards" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "works" ADD CONSTRAINT "works_awards_check"
  CHECK (jsonb_typeof("awards") = 'array');
ALTER TABLE "products" ADD COLUMN "editorial_reviews" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "products" ADD CONSTRAINT "products_editorial_reviews_check"
  CHECK (jsonb_typeof("editorial_reviews") = 'array');
