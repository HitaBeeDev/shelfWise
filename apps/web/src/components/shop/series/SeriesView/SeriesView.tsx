import type { SeriesDetail } from "@shelfwise/shared";

import { Reveal } from "@/components/ui/Reveal";
import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";

import { SeriesExtras } from "./SeriesExtras";
import { SeriesHeader } from "./SeriesHeader";
import { SeriesVolumes } from "./SeriesVolumes";

interface SeriesViewProps {
  lang: Locale;
  series: SeriesDetail;
  order: "publication" | "reading";
}

/** What the reader owns and "Buy all volumes" are filled in on the client. */
export function SeriesView({ lang, series, order }: SeriesViewProps) {
  const t = getT(lang);
  const reading = order === "reading" && series.hasReadingOrder;
  return (
    <div className="grid gap-10">
      <SeriesHeader series={series} reading={reading} lang={lang} t={t} />
      <Reveal>
        <SeriesVolumes series={series} reading={reading} lang={lang} t={t} />
      </Reveal>
      <SeriesExtras
        id="box-sets"
        title={t("seriesPage.boxSets")}
        slug={series.slug}
        works={series.boxSets}
        lang={lang}
        t={t}
      />
      <SeriesExtras
        id="companions"
        title={t("seriesPage.companions")}
        slug={series.slug}
        works={series.companions}
        lang={lang}
        t={t}
      />
    </div>
  );
}
