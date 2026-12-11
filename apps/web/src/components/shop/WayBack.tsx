"use client";

import { useQuery } from "@tanstack/react-query";

import { BookCard } from "@/components/shop/BookCard/BookCard";
import { SearchBar } from "@/components/shop/SearchBar/SearchBar";
import { buttonClasses } from "@/components/ui/button-classes";
import { Link } from "@/i18n/client/Link";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { bookKeys } from "@/lib/query-keys/catalog-keys";
import { routes } from "@/lib/routes";

/** Books shown: one row on a wide screen. */
const POPULAR = 5;

/**
 * The way back from a dead end, under the not-found and error
 * messages: a search box, five popular books in the page's language (each edition once,
 * covers first, as on the home page) and a link home. The books load in the browser, so
 * the error page can show them too; if the shop's API is what failed, they quietly don't.
 */
export function WayBack() {
  const t = useT();
  const lang = useLang();
  const popular = useQuery({
    queryKey: [...bookKeys.lists(), "way-back", lang],
    queryFn: ({ signal }) =>
      endpoint("books.list", {
        query: { language: lang, inStock: true, sort: "relevance", limit: 24 },
        signal,
      }),
    select: (data) => {
      const seen = new Set<string>();
      const unique = data.items.filter((b) => !seen.has(b.workId) && seen.add(b.workId));
      const hasCover = (b: (typeof unique)[number]) => b.coverId !== null || b.coverUrl !== null;
      return [...unique.filter(hasCover), ...unique.filter((b) => !hasCover(b))].slice(0, POPULAR);
    },
    retry: false,
    staleTime: 5 * 60_000,
  });

  return (
    <div className="grid gap-10">
      <div className="mx-auto grid w-full max-w-xl gap-3">
        <SearchBar />
        <Link
          href={routes.home()}
          className={buttonClasses({ variant: "secondary", className: "justify-self-center" })}
        >
          {t("notFound.back")}
        </Link>
      </div>
      {popular.data && popular.data.length > 0 && (
        <section aria-labelledby="way-back-popular" className="grid gap-5">
          <h2 id="way-back-popular" className="font-serif text-2xl">
            {t("wayBack.popular")}
          </h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {popular.data.map((book) => (
              <li key={book.id}>
                <BookCard
                  book={book}
                  sizes="(min-width: 1024px) 19vw, (min-width: 640px) 31vw, 45vw"
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
