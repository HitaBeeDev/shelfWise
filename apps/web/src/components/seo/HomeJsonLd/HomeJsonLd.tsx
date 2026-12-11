import type { Locale } from "@/i18n/config/config.types";

import { JsonLd } from "../JsonLd";
import { homeGraph } from "./home-graph";

export function HomeJsonLd({ lang }: { lang: Locale }) {
  return <JsonLd data={homeGraph(lang)} />;
}
