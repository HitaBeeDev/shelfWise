import type { BookDetail } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { GenreName } from "@/i18n/client/GenreName";
import { Link } from "@/i18n/client/Link";
import { INTL_LOCALE } from "@/i18n/config/config.constants";
import { type Locale } from "@/i18n/config/config.types";
import type { TFunction } from "@/i18n/messages/messages.types";
import { formatCentimetres } from "@/lib/format-centimetres";
import { routes } from "@/lib/routes";

interface BookDetailsListProps {
  book: BookDetail;
  t: TFunction;
  lang: Locale;
}

export function BookDetailsList({ book, t, lang }: BookDetailsListProps) {
  const rows: [string, ReactNode][] = [[t("details.format"), t(`format.${book.format}.label`)]];
  if (book.editionFeatures.length) {
    const features = book.editionFeatures.map((f) => t(`edition.${f}`)).join(" · ");
    rows.push([t("details.edition"), features]);
  }
  rows.push([t("details.pages"), book.pages]);
  if (book.dimensions) {
    const { heightMm, widthMm, depthMm } = book.dimensions;
    const size = [heightMm, widthMm, depthMm].map((mm) => formatCentimetres(mm, lang));
    rows.push([t("details.size"), `${size.join(" × ")} cm`]);
  }
  if (book.weightGrams !== null) {
    rows.push([t("details.weight"), `${book.weightGrams.toLocaleString(INTL_LOCALE[lang])} g`]);
  }
  if (book.readingAgeMin !== null) {
    rows.push([t("details.readingAge"), t("details.ages", { age: book.readingAgeMin })]);
  }
  rows.push(
    [t("details.language"), t(`language.${book.language}`)],
    [t("details.publisher"), book.publisher],
    [t("details.published"), book.publishedYear],
    [
      t("details.genre"),
      <Link
        key="genre"
        href={routes.genre(book.genre.slug)}
        className="underline decoration-line-strong underline-offset-4 hover:decoration-current"
      >
        <GenreName slug={book.genre.slug} name={book.genre.name} />
      </Link>,
    ],
    [
      t("details.isbn"),
      <span key="isbn" className="font-mono text-sm select-all">
        {book.isbn}
      </span>,
    ],
  );
  return (
    <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
