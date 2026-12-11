import { Suspense } from "react";

import { SeriesSkeleton } from "@/components/shop/series/SeriesSkeleton";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";

import { generateSeriesMetadata } from "./generateSeriesMetadata";
import { SeriesFromParams } from "./SeriesFromParams";

export const generateMetadata = generateSeriesMetadata;

export default function SeriesPage({ params, searchParams }: PageProps<"/[lang]/series/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6">
      <SectionErrorBoundary title={<T k="seriesPage.error" />}>
        <Suspense fallback={<SeriesSkeleton />}>
          <SeriesFromParams params={params} searchParams={searchParams} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
