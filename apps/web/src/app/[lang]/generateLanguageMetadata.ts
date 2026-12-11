import type { Metadata } from "next";

import { getT } from "@/i18n/messages/get-t";
import { defaultOpenGraph } from "@/i18n/server/default-open-graph";
import { getLang } from "@/i18n/server/get-lang";
import { SITE_URL } from "@/lib/env";

type Params = LayoutProps<"/[lang]">["params"];

export async function generateLanguageMetadata({ params }: { params: Params }): Promise<Metadata> {
  const lang = await getLang(params);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: "Shelfwise", template: "%s · Shelfwise" },
    description: getT(lang)("site.description"),
    // Pages without their own (the private ones) share these; public pages extend them.
    openGraph: defaultOpenGraph(lang),
    twitter: { card: "summary_large_image" },
  };
}
