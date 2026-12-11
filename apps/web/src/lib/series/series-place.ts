import type { BookSeries } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";

import { formatVolumeNumbers } from "./format-volume-numbers";

/**
 * What the book is in its series, after the series name: "Volume 3",
 * "Volumes 1–3 in one box", "Companion book".
 */
export function seriesPlace(
  series: Pick<BookSeries, "kind" | "position" | "covers">,
  lang: Locale = "en",
): string {
  const t = getT(lang);
  if (series.kind === "volume") return t("series.volume", { n: series.position ?? "" });
  if (series.kind === "boxSet") {
    return t("series.boxSet", { numbers: formatVolumeNumbers(series.covers, lang) });
  }
  return t("series.companionBook");
}
