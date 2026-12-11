import type { SeriesDetail } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";

import { JsonLd } from "../JsonLd";
import { seriesGraph } from "./series-graph";

export function SeriesJsonLd({ series, lang }: { series: SeriesDetail; lang: Locale }) {
  return <JsonLd data={seriesGraph(series, lang)} />;
}
