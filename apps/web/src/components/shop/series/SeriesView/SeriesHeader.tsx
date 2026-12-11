import type { SeriesDetail } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";
import type { TFunction } from "@/i18n/messages/messages.types";
import { formatVolumeNumbers } from "@/lib/series/format-volume-numbers";

import { BuyAllVolumes } from "../BuyAllVolumes";
import { SeriesOwnedNote } from "../SeriesOwned/SeriesOwnedNote";
import { SeriesOrderNav } from "./SeriesOrderNav";

interface SeriesHeaderProps {
  series: SeriesDetail;
  reading: boolean;
  lang: Locale;
  t: TFunction;
}

export function SeriesHeader({ series, reading, lang, t }: SeriesHeaderProps) {
  return (
    <header className="grid gap-4">
      <div className="grid gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
          {t("seriesPage.eyebrow")}
        </p>
        <h1 className="font-serif text-5xl tracking-tight text-balance">{series.name}</h1>
        <p className="text-sm text-ink-muted">
          {t(series.volumes.length === 1 ? "seriesPage.inShop.one" : "seriesPage.inShop.other", {
            count: series.volumes.length,
          })}
          {series.missing.length > 0 &&
            t(series.missing.length === 1 ? "seriesPage.missing.one" : "seriesPage.missing.other", {
              numbers: formatVolumeNumbers(series.missing, lang),
            })}
        </p>
        <SeriesOwnedNote
          slug={series.slug}
          missing={series.missing}
          volumes={series.volumes.map((v) => ({
            position: v.position,
            title: v.title,
            slug: v.books[0]?.slug ?? null,
          }))}
        />
      </div>
      {series.hasReadingOrder && <SeriesOrderNav series={series} reading={reading} t={t} />}
      <BuyAllVolumes slug={series.slug} volumes={series.volumes} />
    </header>
  );
}
