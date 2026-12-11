import { T } from "@/i18n/client/T";
import type { Locale } from "@/i18n/config/config.types";
import { formatters } from "@/i18n/format/formatters";

import { loadCatalogLine } from "../home-data/load-catalog-line";

export async function InStock({ lang }: { lang: Locale }) {
  const line = await loadCatalogLine().catch(() => null);
  if (line === null) return null;
  const number = formatters(lang).number;
  return line.kind === "live" ? (
    <T k="home.statement.liveBooks" vars={{ count: number(line.atLeast) }} />
  ) : (
    <T k="home.statement.inStock" vars={{ count: number(line.count) }} />
  );
}
