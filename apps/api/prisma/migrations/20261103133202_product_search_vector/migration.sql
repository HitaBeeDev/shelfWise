-- Full-text search document on products (CHECKLIST 7.2, docs/DECISIONS.md D4).
--
-- Hand-edited: Prisma generated a plain `tsvector` column; this makes it a STORED
-- generated column so Postgres keeps it in sync on every insert/update. The schema
-- declares it as Unsupported("tsvector")? plus the GIN index, so Prisma never emits a
-- DROP for either. Prisma doesn't compare generation expressions: changing the
-- expression later needs another hand-written migration (drop + re-add the column).

-- array_to_string() is only STABLE (it calls the element type's output function), and
-- generated columns may only use IMMUTABLE functions. For text[] the result can't
-- change, so this wrapper is safe to declare IMMUTABLE.
CREATE FUNCTION "shelfwise_text_array_to_string"(text[]) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  AS $$ SELECT array_to_string($1, ' ') $$;

-- 'simple': lowercases and splits words, no language-specific stemming or stop words,
-- so English and German text are treated the same.
-- Weights: A = title + author names, B = tags (subjects), C = description.
ALTER TABLE "products" ADD COLUMN "search_vector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('simple'::regconfig, coalesce("title", '') || ' ' || coalesce("author_names", '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce("shelfwise_text_array_to_string"("tags"), '')), 'B') ||
    setweight(to_tsvector('simple'::regconfig, coalesce("description", '')), 'C')
  ) STORED;

-- CreateIndex
CREATE INDEX "products_search_vector_idx" ON "products" USING GIN ("search_vector");
