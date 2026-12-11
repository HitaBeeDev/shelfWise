import { Suspense } from "react";

import { SearchResultsSkeleton } from "@/components/shop/search/SearchResultsSkeleton";
import { SearchBar } from "@/components/shop/SearchBar/SearchBar";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";

import { generateSearchMetadata } from "./generateSearchMetadata";
import { SearchBoxFromSearchParams } from "./SearchBoxFromSearchParams";
import { SearchResultsFromParams } from "./SearchResultsFromParams";

export const generateMetadata = generateSearchMetadata;

export default function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  return (
    // minmax(0, 1fr): a grid column otherwise grows to its widest child's minimum, and
    // the hero search box (input + button) pushed the page 14px past a phone's screen.
    <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="sr-only">
          <T k="search.title" />
        </h1>
        <Suspense fallback={<SearchBar variant="hero" />}>
          <SearchBoxFromSearchParams searchParams={searchParams} />
        </Suspense>
      </div>
      <SectionErrorBoundary title={<T k="search.error" />}>
        <Suspense fallback={<SearchResultsSkeleton />}>
          <SearchResultsFromParams params={params} searchParams={searchParams} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
