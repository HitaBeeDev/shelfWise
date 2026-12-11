import type { SeriesDetail } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard/BookCard";
import { Link } from "@/i18n/client/Link";
import type { Locale } from "@/i18n/config/config.types";
import type { TFunction } from "@/i18n/messages/messages.types";
import { richText } from "@/i18n/messages/rich-text";
import { routes } from "@/lib/routes";
import { formatVolumeNumbers } from "@/lib/series/format-volume-numbers";
import { ordinal as nth } from "@/lib/series/ordinal";

import { OwnedMark } from "../SeriesOwned/OwnedMark";
import { Label } from "./Label";
import { OtherEditions } from "./OtherEditions";
import { seriesSlots } from "./series-slots";
import { GRID } from "./series-view.constants";

interface SeriesVolumesProps {
  series: SeriesDetail;
  reading: boolean;
  lang: Locale;
  t: TFunction;
}

export function SeriesVolumes({ series, reading, lang, t }: SeriesVolumesProps) {
  return (
    <section aria-label={t("seriesPage.volumes")}>
      <ol className={GRID}>
        {seriesSlots(series, reading).map((slot, i) =>
          slot.kind === "volume" ? (
            <li key={slot.volume.workId}>
              <Label>
                {reading
                  ? t("seriesPage.nthToRead", { nth: nth(i + 1, lang), n: slot.n })
                  : t("seriesPage.volume", { n: slot.n })}
              </Label>
              <BookCard book={slot.volume.books[0]!}>
                <OwnedMark slug={series.slug} workId={slot.volume.workId} positions={[slot.n]} />
                <OtherEditions books={slot.volume.books} t={t} />
              </BookCard>
            </li>
          ) : (
            <li key={`missing-${slot.n}`}>
              <Label>{t("seriesPage.volume", { n: slot.n })}</Label>
              <div className="grid aspect-[2/3] place-content-center gap-2 rounded-md border border-dashed border-line-strong p-4 text-center">
                <p className="text-sm text-ink-muted">{t("seriesPage.notInShop")}</p>
              </div>
            </li>
          ),
        )}
      </ol>
      {reading && series.missing.length > 0 && (
        <p className="mt-6 text-sm text-ink-muted">
          {richText(
            t(
              series.missing.length === 1
                ? "seriesPage.missingReading.one"
                : "seriesPage.missingReading.other",
              {
                numbers: formatVolumeNumbers(series.missing, lang),
              },
            ),
            {
              link: (
                <Link href={routes.series(series.slug)} className="text-accent hover:underline" />
              ),
            },
          )}
        </p>
      )}
    </section>
  );
}
