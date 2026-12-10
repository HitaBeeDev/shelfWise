import type { Signals } from "./shelf-signals.js";

interface AuthoredProduct {
  id: string;
  workId: string;
  title: string;
  authors: { authorId: string }[];
}

/** The rows ReaderSignals reads, before they become signals. */
export interface SignalRows {
  items: {
    product:
      | (AuthoredProduct & {
          language: string;
          work: { seriesId: string | null; seriesPosition: number | null; seriesCovers: number[] };
        })
      | null;
  }[];
  reviews: { rating: number; product: AuthoredProduct }[];
  interests: { genreId: string }[];
  dismissed: { workId: string; work: { editions: { id: string; title: string }[] } }[];
}

export function toSignals({ items, reviews, interests, dismissed }: SignalRows): Signals {
  return {
    bought: boughtSignals(items),
    rated: reviews.map(({ rating, product: p }) => ({
      productId: p.id,
      workId: p.workId,
      title: p.title,
      authorIds: p.authors.map((a) => a.authorId),
      rating,
    })),
    interests: new Set(interests.map((i) => i.genreId)),
    // One edition per work stands for it.
    dismissed: dismissed.flatMap(({ workId, work }) => {
      const edition = work.editions[0];
      return edition ? [{ productId: edition.id, workId, title: edition.title }] : [];
    }),
  };
}

/** Each edition once, most recent purchase first. */
function boughtSignals(items: SignalRows["items"]): Signals["bought"] {
  const seen = new Set<string>();
  const bought: Signals["bought"] = [];
  for (const { product: p } of items) {
    if (!p || seen.has(p.id)) continue;
    seen.add(p.id);
    bought.push({
      productId: p.id,
      workId: p.workId,
      title: p.title,
      language: p.language,
      authorIds: p.authors.map((a) => a.authorId),
      seriesId: p.work.seriesId,
      // A box set counts as its last volume.
      seriesPosition:
        p.work.seriesPosition ??
        (p.work.seriesCovers.length > 0 ? Math.max(...p.work.seriesCovers) : null),
    });
  }
  return bought;
}
