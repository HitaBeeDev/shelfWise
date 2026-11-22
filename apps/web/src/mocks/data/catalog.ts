import type { Author, AuthorCredit, Genre, Product, Work } from "@shelfwise/shared";
import { slugify } from "@shelfwise/shared";

import { SOURCE_AUTHOR_BIOS, SOURCE_GENRES, SOURCE_WORKS } from "./catalog-source";

/** Admin-only fields the mock keeps next to each product. */
export type MockProduct = Product & {
  lowStockThreshold: number;
  customCover: { url: string; publicId: string; alt: string } | null;
};

/** Small deterministic hash, so generated prices/stock are stable across restarts. */
export function hash(input: string): number {
  let h = 2166136261;
  for (const char of input) {
    h ^= char.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export { slugify };

/** A valid ISBN-13 in the 979-8-99… range. Mock only: not a real book's ISBN. */
export function mockIsbn(n: number): string {
  const body = `97989${String(n).padStart(7, "0")}`;
  const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return `${body}${(10 - (sum % 10)) % 10}`;
}

/** Paperback €8–14.99, hardcover €18–29.99, ending in .00 or .99 (one fixed price per edition). */
function priceFor(format: "PAPERBACK" | "HARDCOVER", seed: number): number {
  const euros = format === "PAPERBACK" ? 8 + (seed % 7) : 18 + (seed % 12);
  return euros * 100 + (seed & 1 ? 99 : 0);
}

/** Mostly well stocked; some sold out, some "only N left", to exercise every UI state. */
function stockFor(seed: number): number {
  const bucket = seed % 10;
  if (bucket === 0) return 0;
  if (bucket === 1) return 2;
  if (bucket === 2) return 3;
  return 5 + (seed % 36);
}

const BASE_DATE = Date.UTC(2026, 0, 5);
const day = (n: number) => new Date(BASE_DATE + n * 86_400_000).toISOString();

export const GENRES: Genre[] = SOURCE_GENRES.map((g) => ({
  id: `gen_${g.slug}`,
  slug: g.slug,
  name: g.name,
  parentId: g.parent ? `gen_${g.parent}` : null,
}));

const genreBySlug = new Map(GENRES.map((g) => [g.slug, g]));

const authorMap = new Map<string, Author>();
function authorFor(name: string): Author {
  let author = authorMap.get(name);
  if (!author) {
    const slug = slugify(name);
    author = {
      id: `aut_${slug}`,
      slug,
      name,
      openLibraryKey: null,
      bio: SOURCE_AUTHOR_BIOS[name] ?? null,
      // Portraits come from Commons with the real seed (CHECKLIST 25.5); none in the mocks.
      photo: null,
    };
    authorMap.set(name, author);
  }
  return author;
}

export const WORKS: Work[] = [];
export const PRODUCTS: MockProduct[] = [];

let editionIndex = 0;
for (const source of SOURCE_WORKS) {
  const work: Work = {
    id: `wrk_${source.key}`,
    title: source.title,
    openLibraryKey: null,
    firstPublishedYear: source.firstPublished,
  };
  WORKS.push(work);

  const genre = genreBySlug.get(source.genre);
  if (!genre) throw new Error(`Unknown genre ${source.genre} for ${source.key}`);

  for (const edition of source.editions) {
    editionIndex++;
    const title = edition.title ?? source.title;
    const seed = hash(`${source.key}:${edition.format}:${edition.language}`);

    const credits: AuthorCredit[] = source.authors.map((name, position) => ({
      author: pickRef(authorFor(name)),
      role: "AUTHOR",
      position,
    }));
    if (edition.translator) {
      credits.push({
        author: pickRef(authorFor(edition.translator)),
        role: "TRANSLATOR",
        position: credits.length,
      });
    }

    PRODUCTS.push({
      // The Internet Archive copy and edition details (CHECKLIST 25.1): none in the mocks.
      readOnline: null,
      editionFeatures: [],
      dimensions: null,
      weightGrams: null,
      readingAgeMin: null,
      outOfPrint: false,
      tableOfContents: [],
      editorialReviews: [],
      id: `prd_${String(editionIndex).padStart(3, "0")}`,
      slug: `${slugify(title)}-${edition.format.toLowerCase()}`,
      isbn: mockIsbn(editionIndex),
      workId: work.id,
      title,
      subtitle: null,
      description: source.description,
      format: edition.format,
      pages: edition.pages,
      language: edition.language,
      publishedYear: edition.year,
      publisher: edition.publisher,
      priceCents: priceFor(edition.format, seed),
      stock: stockFor(seed),
      isActive: true,
      tags: source.tags,
      genre: { id: genre.id, slug: genre.slug, name: genre.name },
      coverId: edition.coverId ?? null,
      coverUrl: null,
      authors: credits,
      authorNames: credits.map((c) => c.author.name).join(", "),
      ratingAvg: Math.round((3.4 + (seed % 15) / 10) * 10) / 10,
      ratingCount: 3 + (seed % 240),
      createdAt: day(editionIndex),
      updatedAt: day(editionIndex + 30),
      lowStockThreshold: 3,
      customCover: null,
    });
  }
}

export const AUTHORS: Author[] = [...authorMap.values()];

function pickRef(author: Author) {
  return { id: author.id, slug: author.slug, name: author.name };
}
