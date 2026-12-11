import { Suspense } from "react";

import { CatalogSkeleton } from "@/components/shop/catalog/CatalogSkeleton";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";
import { staticPageMetadata } from "@/i18n/staticPageMetadata";
import { routes } from "@/lib/routes";

import { CatalogFromParams } from "./CatalogFromParams";

export const generateMetadata = staticPageMetadata(
  routes.books(),
  "catalog.meta.title",
  "catalog.meta.description",
);

export default function BooksPage({ params, searchParams }: PageProps<"/[lang]/books">) {
  return (
    <SectionErrorBoundary title={<T k="catalog.error" />} className="mx-auto my-16 w-full max-w-xl">
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogFromParams params={params} searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
