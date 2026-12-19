/**
 * Writes the website's built-in catalog (apps/web/src/mocks/data/shop-catalog.json) from a
 * running API, so the hosted demo needs no API or database. Public catalog answers only:
 * no accounts, no orders. Run the API with OPEN_LIBRARY_LIVE=false, then
 * `API=http://localhost:4000 INTERNAL_API_SECRET=<the API's> node scripts/export-demo-catalog.ts`.
 */
import { writeFileSync } from "node:fs";

type Json = Record<string, any>;

const base = `${process.env.API ?? "http://localhost:4000"}/api/v1`;
const headers = { "x-internal-secret": process.env.INTERNAL_API_SECRET ?? "" };
const PARALLEL = 8;

async function get(path: string): Promise<Json> {
  const res = await fetch(base + path, { headers });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return (await res.json()) as Json;
}

async function each<T, R>(items: T[], read: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += PARALLEL) {
    results.push(...(await Promise.all(items.slice(i, i + PARALLEL).map(read))));
  }
  return results;
}

const slugs = (entries: { slug: string }[]) => entries.map((entry) => entry.slug);

const sitemap = await get("/sitemap");
const works = new Map<string, Json>();
const reviews: Json[] = [];

const products = await each(slugs(sitemap.books), async (slug) => {
  const { work, awards, otherEditions: _others, series, ...book } = await get(`/books/${slug}`);
  works.set(work.id, { ...work, awards });
  const similar = slugs((await get(`/books/${slug}/similar`)).items);
  if (book.ratingCount > 0) {
    for (const review of (await get(`/books/${slug}/reviews?limit=50`)).items) {
      reviews.push({ ...review, productId: book.id });
    }
  }
  return { ...book, series, similar };
});

const authors = await each(slugs(sitemap.authors), async (slug) => {
  const { books: _books, ...author } = await get(`/authors/${slug}`);
  return author;
});

// Books inside a series page or a collection are stored by slug.
const series = await each(slugs(sitemap.series), async (slug) => {
  const page = await get(`/series/${slug}`);
  const bySlug = (group: Json) => ({ ...group, books: slugs(group.books) });
  return {
    ...page,
    volumes: page.volumes.map(bySlug),
    boxSets: page.boxSets.map(bySlug),
    companions: page.companions.map(bySlug),
  };
});

const collections = (await get("/collections")).items.map((collection: Json) => ({
  ...collection,
  books: collection.books.map(({ book, note }: Json) => ({ slug: book.slug, note })),
}));

const genres = ((await get("/genres")) as unknown as Json[]).flatMap(({ children, ...parent }) =>
  [parent, ...children].map(({ bookCount: _count, ...genre }: Json) => genre),
);

const catalog = {
  genres,
  authors,
  works: [...works.values()],
  products,
  series,
  collections,
  reviews,
};
const file = new URL("../apps/web/src/mocks/data/shop-catalog.json", import.meta.url);
writeFileSync(file, `${JSON.stringify(catalog)}\n`);
for (const [name, list] of Object.entries(catalog)) console.log(name, list.length);
