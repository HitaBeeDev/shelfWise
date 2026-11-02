import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogSkeleton } from "@/components/shop/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/shop/catalog/CatalogView";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";

export const metadata: Metadata = {
  title: "All books",
  description:
    "Browse every English and German book in the shop, with filters for price, format, language and length.",
};

async function Catalog({ searchParams }: Pick<PageProps<"/books">, "searchParams">) {
  return <CatalogView searchParams={await searchParams} />;
}

export default function BooksPage({ searchParams }: PageProps<"/books">) {
  return (
    <SectionErrorBoundary
      title="Couldn't load the catalog"
      className="mx-auto my-16 w-full max-w-xl"
    >
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
