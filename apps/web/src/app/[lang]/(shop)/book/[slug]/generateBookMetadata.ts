import { coverImageUrl } from "@shelfwise/shared";
import type { Metadata } from "next";

import { localizeHref } from "@/i18n/config/localize-href";
import { getT } from "@/i18n/messages/get-t";
import { defaultOpenGraph } from "@/i18n/server/default-open-graph";
import { getLang } from "@/i18n/server/get-lang";
import { localeAlternates } from "@/i18n/server/locale-alternates";
import { metaDescription } from "@/lib/meta-description";
import { routes } from "@/lib/routes";
import { getBook } from "@/lib/server-api/get-book";

type Params = PageProps<"/[lang]/book/[slug]">["params"];

export async function generateBookMetadata({ params }: { params: Params }): Promise<Metadata> {
  const lang = await getLang(params);
  const t = getT(lang);
  const book = await getBook((await params).slug);
  if (!book) return { title: t("bookPage.notFound") };
  const by = book.authors
    .filter((a) => a.role === "AUTHOR")
    .map((a) => a.author.name)
    .join(", ");
  const description = metaDescription(book.description);
  const image = coverImageUrl(book) ?? undefined;
  return {
    title: t("bookPage.titleBy", { title: book.title, authors: by }),
    description,
    // One canonical URL per edition and language; other formats link to each other.
    alternates: localeAlternates(routes.book(book.slug), lang),
    // Open Graph replaces the layout's as a whole, so it's rebuilt from the defaults.
    openGraph: {
      ...defaultOpenGraph(lang),
      type: "book",
      title: book.title,
      description,
      url: localizeHref(routes.book(book.slug), lang),
      ...(image
        ? { images: [{ url: image, alt: t("common.coverOf", { title: book.title }) }] }
        : {}),
    },
  };
}
