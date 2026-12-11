import { Suspense } from "react";

import { CatalogSkeleton } from "@/components/shop/catalog/CatalogSkeleton";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";

import { CatalogFromParams } from "./CatalogFromParams";
import { generateGenreMetadata } from "./generateGenreMetadata";

export const generateMetadata = generateGenreMetadata;

/**
 * No generateStaticParams: the catalog reads search params, so it renders per request,
 * and the static shell (header, skeleton) is served instantly while it streams.
 */
export default function GenrePage({ params, searchParams }: PageProps<"/[lang]/books/[genre]">) {
  return (
    <SectionErrorBoundary
      title={<T k="catalog.errorGenre" />}
      className="mx-auto my-16 w-full max-w-xl"
    >
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogFromParams params={params} searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
