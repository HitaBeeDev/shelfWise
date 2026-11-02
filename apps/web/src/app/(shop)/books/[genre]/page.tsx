import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogSkeleton } from "@/components/shop/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/shop/catalog/CatalogView";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";

/** "science-fiction" → "Science fiction": a title without waiting for the API. */
const titleFromSlug = (slug: string) =>
  slug.charAt(0).toUpperCase() + slug.slice(1).replaceAll("-", " ");

export async function generateMetadata({ params }: PageProps<"/books/[genre]">): Promise<Metadata> {
  const { genre } = await params;
  const name = titleFromSlug(genre);
  return {
    title: `${name} books`,
    description: `${name} books in English and German. Filter by price, format, language and length.`,
  };
}

async function Catalog({ params, searchParams }: PageProps<"/books/[genre]">) {
  const [{ genre }, query] = await Promise.all([params, searchParams]);
  return <CatalogView genreSlug={genre} searchParams={query} />;
}

/**
 * No generateStaticParams: the catalog reads search params, so it renders per request,
 * and the static shell (header, skeleton) is served instantly while it streams.
 */
export default function GenrePage(props: PageProps<"/books/[genre]">) {
  return (
    <SectionErrorBoundary
      title="Couldn't load this genre"
      className="mx-auto my-16 w-full max-w-xl"
    >
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog {...props} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
