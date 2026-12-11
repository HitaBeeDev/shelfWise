import type { SearchResponse } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Link } from "@/i18n/client/Link";
import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";
import { localizeSearchText } from "@/i18n/search-text/localize-search-text";
import { routes } from "@/lib/routes";

/** Why the book matched, and its other editions. */
export function ResultExtras({
  book,
  lang,
}: {
  book: SearchResponse["items"][number];
  lang: Locale;
}) {
  const t = getT(lang);
  return (
    <>
      {book.matchReasons.length > 0 && (
        <p className="text-xs text-ink-muted">
          <span className="font-medium text-discovery">{t("search.matches")}</span>{" "}
          {book.matchReasons.map((r) => localizeSearchText(lang, r)).join(" · ")}
        </p>
      )}
      {book.alsoAvailableIn.length > 0 && (
        <p className="relative z-10 text-xs text-ink-muted">
          {t("search.alsoIn")}{" "}
          {book.alsoAvailableIn.map((edition, j) => (
            <span key={edition.slug}>
              {j > 0 && ", "}
              <Link
                href={routes.book(edition.slug)}
                className="underline decoration-line-strong underline-offset-2 hover:text-ink"
              >
                {lang === "en"
                  ? t(`format.${edition.format}.label`).toLowerCase()
                  : t(`format.${edition.format}.label`)}{" "}
                {formatCents(edition.priceCents)}
              </Link>
            </span>
          ))}
        </p>
      )}
    </>
  );
}
