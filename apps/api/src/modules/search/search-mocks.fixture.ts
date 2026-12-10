import type { Mock } from "vitest";

import type { Edition } from "./group-by-work.js";
import type { CachedSearch } from "./search-cache.js";
import { edition, genreTree, id, row, vocabularyOf } from "./search-catalog.fixture.js";

export interface SearchMocks {
  books: Edition[];
  state: { rows: ReturnType<typeof row>[] };
  prisma: { $queryRaw: Mock; product: { findMany: Mock } };
  editions: { load: Mock };
  store: Map<string, CachedSearch>;
  cache: { get: Mock; set: Mock };
  queryVectors: { build: Mock };
  vectors: { search: Mock };
  keywords: { search: Mock };
  popular: { popular: Mock; zeroResultFallback: Mock };
  searchLog: { record: Mock };
  spelling: { vocabulary: Mock };
  genres: { tree: Mock };
  reset: () => void;
}

/** Storage and model doubles for three books: #1 and #2 are vector hits, #2 a keyword hit. */
export function searchMocks(): SearchMocks {
  const books = [edition(1), edition(2), edition(3)];
  const state = { rows: books.map((e) => row(e)) };
  const prisma = {
    $queryRaw: vi.fn(),
    product: {
      findMany: vi.fn(({ where }: { where: { id: { in: string[] } } }) =>
        Promise.resolve(state.rows.filter((r) => where.id.in.includes(r.id))),
      ),
    },
  };
  const editions = {
    load: vi.fn((ids: string[]) =>
      Promise.resolve({
        matched: new Map(books.filter((b) => ids.includes(b.id)).map((b) => [b.id, b])),
        editionsByWork: new Map(books.map((b) => [b.workId, [b]])),
      }),
    ),
  };
  const store = new Map<string, CachedSearch>();
  const cache = {
    get: vi.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    set: vi.fn((key: string, value: CachedSearch) => {
      store.set(key, structuredClone(value));
      return Promise.resolve();
    }),
  };
  const mocks: Omit<SearchMocks, "reset"> = {
    books,
    state,
    prisma,
    editions,
    store,
    cache,
    queryVectors: { build: vi.fn() },
    vectors: { search: vi.fn() },
    keywords: { search: vi.fn() },
    popular: { popular: vi.fn(), zeroResultFallback: vi.fn() },
    searchLog: { record: vi.fn() },
    spelling: { vocabulary: vi.fn(() => Promise.resolve(vocabularyOf())) },
    genres: { tree: vi.fn(() => Promise.resolve(genreTree())) },
  };
  const reset = () => {
    store.clear();
    state.rows = books.map((e) => row(e));
    mocks.queryVectors.build.mockResolvedValue({
      vector: [1, 0],
      likeBook: null,
      excludeWorkIds: [],
    });
    mocks.vectors.search.mockResolvedValue([
      { id: id(1), distance: 0.3 },
      { id: id(2), distance: 0.4 },
    ]);
    mocks.keywords.search.mockResolvedValue({ fullText: [{ id: id(2) }], title: [], author: [] });
    prisma.$queryRaw.mockResolvedValue([]);
  };
  return { ...mocks, reset };
}
