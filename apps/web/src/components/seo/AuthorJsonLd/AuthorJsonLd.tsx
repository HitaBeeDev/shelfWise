import type { Author } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";

import { JsonLd } from "../JsonLd";
import { authorGraph } from "./author-graph";

export function AuthorJsonLd({ author, lang }: { author: Author; lang: Locale }) {
  return <JsonLd data={authorGraph(author, lang)} />;
}
