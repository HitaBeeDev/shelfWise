import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogSkeleton } from "@/components/shop/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/shop/catalog/CatalogView";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client";
import { getT, hasMessage } from "@/i18n/messages";
import { getLang, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

/** "science-fiction" → "Science fiction": a title without waiting for the API. */
const titleFromSlug = (slug: string) =>
  slug.charAt(0).toUpperCase() + slug.slice(1).replaceAll("-", " ");

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/books/[genre]">): Promise<Metadata> {
  const { genre } = await params;
  const lang = await getLang(params);
  const t = getT(lang);
  const key = `genre.${genre}`;
  const name = hasMessage(key) ? t(key) : titleFromSlug(genre);
  return {
    title: t("catalog.meta.genreTitle", { name }),
    description: t("catalog.meta.genreDescription", { name }),
    alternates: localeAlternates(routes.genre(genre), lang),
  };
}

async function Catalog({ params, searchParams }: PageProps<"/[lang]/books/[genre]">) {
  const [{ genre }, lang, query] = await Promise.all([params, getLang(params), searchParams]);
  return <CatalogView lang={lang} genreSlug={genre} searchParams={query} />;
}

/**
 * No generateStaticParams: the catalog reads search params, so it renders per request,
 * and the static shell (header, skeleton) is served instantly while it streams.
 */
export default function GenrePage(props: PageProps<"/[lang]/books/[genre]">) {
  return (
    <SectionErrorBoundary
      title={<T k="catalog.errorGenre" />}
      className="mx-auto my-16 w-full max-w-xl"
    >
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog {...props} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
