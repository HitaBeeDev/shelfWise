import type { Metadata } from "next";

import { type Locale } from "../config/config.types";
import { localizeHref } from "../config/localize-href";
import { defaultOpenGraph } from "./default-open-graph";
import { localeAlternates } from "./locale-alternates";

/**
 * A public page's metadata: its title and description, canonical and hreflang, and the
 * same for link previews (Open Graph replaces the layout's as a whole, so it's rebuilt
 * from `defaultOpenGraph`). `path` is the English path ("/books").
 */
export function publicPageMetadata(
  path: string,
  lang: Locale,
  { title, description }: { title: string; description: string },
): Metadata {
  return {
    title,
    description,
    alternates: localeAlternates(path, lang),
    openGraph: {
      ...defaultOpenGraph(lang),
      title,
      description,
      url: localizeHref(path, lang),
    },
  };
}
