import type { Prisma } from "../../../generated/prisma/client.js";
import type { ProviderBook } from "../book-provider.js";

/** One per language and format. */
const MAX_NEW_EDITIONS = 4;

/** What enrichment needs to know about a saved book. */
export const enrichmentSelect = {
  id: true,
  description: true,
  language: true,
  genre: { select: { slug: true } },
  tags: true,
  work: {
    select: {
      id: true,
      title: true,
      openLibraryKey: true,
      firstPublishedYear: true,
      editions: { select: { language: true, format: true } },
    },
  },
  authors: {
    orderBy: { position: "asc" },
    select: { author: { select: { name: true, openLibraryKey: true } } },
  },
} satisfies Prisma.ProductSelect;

/** Editions in a language and format the work doesn't have yet, at most MAX_NEW_EDITIONS. */
export function missingEditions(
  editions: readonly ProviderBook[],
  existing: readonly { language: string; format: string }[],
): ProviderBook[] {
  const have = new Set(existing.map((e) => `${e.language}:${e.format}`));
  const wanted: ProviderBook[] = [];
  for (const edition of editions) {
    const kind = `${edition.language}:${edition.format}`;
    if (have.has(kind)) continue;
    have.add(kind);
    wanted.push(edition);
    if (wanted.length === MAX_NEW_EDITIONS) break;
  }
  return wanted;
}
