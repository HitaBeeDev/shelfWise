import type { Metadata } from "next";

import { getLang, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]">["params"];

export async function generateHomeMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { alternates: localeAlternates(routes.home(), await getLang(params)) };
}
