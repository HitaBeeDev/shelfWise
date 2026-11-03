/**
 * The shop's genre tree: two top-level genres and their subgenres, one level deep
 * (CHECKLIST 7.1). Same slugs and names as the web app's mock catalog
 * (apps/web/src/mocks/data/catalog-source.ts) and the seed pipeline
 * (scripts/catalog-plan.ts), which a test checks.
 */
export interface SeedGenre {
  slug: string;
  name: string;
  parent: string | null;
}

export const GENRES: readonly SeedGenre[] = [
  { slug: "fiction", name: "Fiction", parent: null },
  { slug: "non-fiction", name: "Non-fiction", parent: null },
  { slug: "mystery", name: "Mystery & Crime", parent: "fiction" },
  { slug: "thriller", name: "Thriller", parent: "fiction" },
  { slug: "fantasy", name: "Fantasy", parent: "fiction" },
  { slug: "science-fiction", name: "Science Fiction", parent: "fiction" },
  { slug: "romance", name: "Romance", parent: "fiction" },
  { slug: "literary", name: "Literary Fiction", parent: "fiction" },
  { slug: "historical", name: "Historical Fiction", parent: "fiction" },
  { slug: "classics", name: "Classics", parent: "fiction" },
  { slug: "history", name: "History", parent: "non-fiction" },
  { slug: "science", name: "Popular Science", parent: "non-fiction" },
  { slug: "biography", name: "Biography & Memoir", parent: "non-fiction" },
];
