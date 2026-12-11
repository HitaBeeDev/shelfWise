import type { Metadata } from "next";

import { getT } from "@/i18n/messages/get-t";
import { hasMessage } from "@/i18n/messages/has-message";
import { getLang } from "@/i18n/server/get-lang";
import { publicPageMetadata } from "@/i18n/server/public-page-metadata";
import { routes } from "@/lib/routes";
import { titleFromSlug } from "@/lib/title-from-slug";

type Params = PageProps<"/[lang]/books/[genre]">["params"];

export async function generateGenreMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { genre } = await params;
  const lang = await getLang(params);
  const t = getT(lang);
  const key = `genre.${genre}`;
  // A title without waiting for the API.
  const name = hasMessage(key) ? t(key) : titleFromSlug(genre);
  return publicPageMetadata(routes.genre(genre), lang, {
    title: t("catalog.meta.genreTitle", { name }),
    description: t("catalog.meta.genreDescription", { name }),
  });
}
