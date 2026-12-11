import type { Metadata } from "next";

import { getLang } from "@/i18n/server/get-lang";
import { localeAlternates } from "@/i18n/server/locale-alternates";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]">["params"];

export async function generateHomeMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { alternates: localeAlternates(routes.home(), await getLang(params)) };
}
