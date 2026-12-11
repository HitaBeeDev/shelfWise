import { Suspense } from "react";

import { CollectionSkeleton } from "@/components/shop/collections/CollectionSkeleton";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";

import { CollectionFromParams } from "./CollectionFromParams";
import { generateCollectionMetadata } from "./generateCollectionMetadata";

export const generateMetadata = generateCollectionMetadata;

export default function CollectionPage({ params }: PageProps<"/[lang]/collections/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6">
      <SectionErrorBoundary title={<T k="collection.error" />}>
        <Suspense fallback={<CollectionSkeleton />}>
          <CollectionFromParams params={params} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
