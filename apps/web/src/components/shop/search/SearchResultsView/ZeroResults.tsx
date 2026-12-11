import { isbnFromQuery, type SearchConstraint, type SearchResponse } from "@shelfwise/shared";

import { BookGrid } from "@/components/shop/BookGrid/BookGrid";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { GenreName } from "@/i18n/client/GenreName";
import { Link } from "@/i18n/client/Link";
import { type TFunction } from "@/i18n/messages/messages.types";
import { richText } from "@/i18n/messages/rich-text";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { NoSuchIsbn } from "./NoSuchIsbn";
import { pageHref } from "./page-href";

export const accent = "font-medium text-accent underline-offset-4 hover:underline";

/**
 */
export function ZeroResults({
  t,
  result,
  ignored,
}: {
  t: TFunction;
  result: SearchResponse;
  ignored: SearchConstraint[];
}) {
  const isbn = isbnFromQuery(result.query);
  if (isbn) return <NoSuchIsbn t={t} isbn={isbn} />;
  const { interpreted, fallback } = result;
  const hard = interpreted.parsed.hard;
  const suggestions = fallback?.suggestions ?? [];
  const didYouMean = fallback?.didYouMean ?? null;
  const relatedGenres = fallback?.relatedGenres ?? [];
  const budget =
    hard.priceMaxCents !== undefined
      ? t("search.popular.under", { price: formatCents(hard.priceMaxCents) })
      : "";
  const language =
    hard.language === "de"
      ? t("search.popular.inGerman")
      : hard.language === "en"
        ? t("search.popular.inEnglish")
        : "";

  return (
    <div className="grid gap-10">
      {didYouMean && (
        <p className="-mt-4 text-lg">
          {richText(t("search.didYouMean", { q: didYouMean }), {
            // Keeps the removed chips: the fix was checked with them removed.
            link: <Link href={pageHref(didYouMean, ignored, 1)} className={accent} />,
          })}
        </p>
      )}
      <div className="grid max-w-2xl gap-3 rounded-md border border-dashed border-line-strong p-6">
        <h2 className="font-serif text-2xl">{t("search.nothing.title")}</h2>
        <p className="text-ink-muted">{t("search.nothing.body")}</p>
        <ul className="grid list-disc gap-1 pl-5 text-sm text-ink-muted">
          {interpreted.chips.length > 0 && <li>{t("search.try.chip")}</li>}
          <li>{t("search.try.fewer")}</li>
          {!didYouMean && <li>{t("search.try.spelling")}</li>}
        </ul>
        {relatedGenres.length > 0 && (
          <nav aria-label={t("search.relatedGenres")} className="mt-2 grid gap-2">
            <p className="text-sm font-medium text-ink">{t("search.browseGenre")}</p>
            <ul className="flex flex-wrap gap-2">
              {relatedGenres.map((genre) => (
                <li key={genre.id}>
                  <Link
                    href={routes.genre(genre.slug)}
                    className={cn(
                      "inline-flex h-8 items-center rounded-full border border-line-strong px-3 text-sm text-ink",
                      "transition-colors hover:border-accent hover:text-accent",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    )}
                  >
                    <GenreName slug={genre.slug} name={genre.name} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      {suggestions.length > 0 && (
        <section className="grid gap-5" aria-labelledby="fallback-heading">
          <h2 id="fallback-heading" className="font-serif text-2xl tracking-tight">
            {t("search.popular")}
            {language}
            {budget}
          </h2>
          <BookGrid books={suggestions} />
        </section>
      )}
    </div>
  );
}
