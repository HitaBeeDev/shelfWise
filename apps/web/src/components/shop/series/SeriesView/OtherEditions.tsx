import type { ProductSummary } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import { type TFunction } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

export function OtherEditions({ books, t }: { books: ProductSummary[]; t: TFunction }) {
  if (books.length < 2) return null;
  return (
    <p className="relative z-10 text-xs text-ink-muted">
      {t("seriesPage.also")}{" "}
      {books.slice(1).map((b, i) => (
        <span key={b.id}>
          {i > 0 && ", "}
          <Link
            href={routes.book(b.slug)}
            className="underline decoration-line-strong underline-offset-2 hover:text-ink"
          >
            {t(`format.${b.format}.label`)} {t(`filter.lang.${b.language}`)}
          </Link>
        </span>
      ))}
    </p>
  );
}
