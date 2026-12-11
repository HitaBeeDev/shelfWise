import type { Metadata } from "next";

import { LEGAL_COPY } from "@/content/legal-copy";
import { getLang } from "@/i18n/server/get-lang";
import { getServerT } from "@/i18n/server/get-server-t";
import { publicPageMetadata } from "@/i18n/server/public-page-metadata";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/impressum">["params"];

export async function generateImpressumMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getServerT(params);
  const lang = await getLang(params);
  return publicPageMetadata(routes.impressum(), lang, {
    title: LEGAL_COPY[lang].title,
    description: t("impressum.description"),
  });
}
