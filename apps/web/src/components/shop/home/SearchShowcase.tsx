import type { Language } from "@shelfwise/shared";
import Link from "next/link";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { SearchChips } from "@/components/shop/search/SearchChips";
import { routes } from "@/lib/routes";
import { getSearchShowcase } from "@/lib/server-api";

/** One demo query per book language (both are in search-eval/queries.json). */
const SHOWCASE_QUERY: Record<Language, string> = {
  en: "a cozy mystery set in winter under €15",
  de: "ein spannender Krimi unter 12 Euro",
};

/**
 * ★ A real search, shown as the results page shows it: what we understood (always
 * applied vs preferences) and the top three books with the reasons each one matched.
 * Nothing here is written by hand: chips and reasons come from the API's parser and
 * ranking, so the example can't promise more than the search does.
 */
export async function SearchShowcase({ language }: { language: Language }) {
  const q = SHOWCASE_QUERY[language];
  const result = await getSearchShowcase(q);
  const books = result.items.slice(0, 3);

  return (
    <div className="grid gap-8 rounded-lg border border-line bg-surface p-5 sm:p-8 lg:grid-cols-[2fr_3fr] lg:gap-12">
      <div className="grid content-start gap-5">
        <p className="text-sm text-ink-muted">Someone typed</p>
        <p lang={language} className="font-serif text-3xl leading-tight text-balance sm:text-4xl">
          “{q}”
        </p>
        <SearchChips q={q} chips={result.interpreted.chips} ignored={[]} />
        <Link
          href={routes.search(q)}
          className="justify-self-start rounded-sm bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          See all {result.pageInfo.totalItems} results
        </Link>
      </div>

      <ol className="grid content-start gap-4" aria-label="Top results">
        {books.map((book) => (
          <li key={book.id}>
            <Link
              href={routes.book(book.slug)}
              className="group grid grid-cols-[4.5rem_1fr] gap-4 rounded-md p-2 hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <BookCover
                title={book.title}
                authorNames={book.authorNames}
                coverId={book.coverId}
                imageUrl={book.coverUrl}
                genreSlug={book.genre.slug}
                coverSize="M"
                sizes="72px"
              />
              <span className="grid content-start gap-1">
                <span className="font-serif text-lg leading-snug text-ink group-hover:underline">
                  {book.title}
                </span>
                <span className="text-sm text-ink-muted">{book.authorNames}</span>
                <span className="text-sm">
                  <span className="font-semibold tabular-nums">{formatCents(book.priceCents)}</span>
                  <span className="text-ink-muted">
                    {" "}
                    · {book.stock <= 3 ? `only ${book.stock} left` : "in stock"}
                  </span>
                </span>
                {book.matchReasons.length > 0 && (
                  <span className="text-xs text-ink-muted">
                    Matched on {book.matchReasons.join(", ")}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
