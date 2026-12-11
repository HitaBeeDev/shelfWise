import type { SeriesDetail } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard/BookCard";
import type { Locale } from "@/i18n/config/config.types";
import type { TFunction } from "@/i18n/messages/messages.types";
import { formatVolumeNumbers } from "@/lib/series/format-volume-numbers";

import { OwnedMark } from "../SeriesOwned/OwnedMark";
import { Label } from "./Label";
import { OtherEditions } from "./OtherEditions";
import { GRID } from "./series-view.constants";

interface SeriesExtrasProps {
  id: "box-sets" | "companions";
  title: string;
  slug: string;
  works: SeriesDetail["boxSets"] | SeriesDetail["companions"];
  lang: Locale;
  t: TFunction;
}

/** Box sets (labelled with the volumes they hold) and companion books. */
export function SeriesExtras({ id, title, slug, works, lang, t }: SeriesExtrasProps) {
  if (works.length === 0) return null;
  return (
    <section aria-labelledby={id} className="grid gap-4">
      <h2 id={id} className="font-serif text-2xl tracking-tight">
        {title}
      </h2>
      <ul className={GRID}>
        {works.map((work) => {
          const covers = "covers" in work ? work.covers : null;
          return (
            <li key={work.workId}>
              {covers && (
                <Label>
                  {t("seriesPage.volumesN", { numbers: formatVolumeNumbers(covers, lang) })}
                </Label>
              )}
              <BookCard book={work.books[0]!}>
                <OwnedMark slug={slug} workId={work.workId} positions={covers ?? []} />
                <OtherEditions books={work.books} t={t} />
              </BookCard>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
