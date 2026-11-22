import { isbnFromQuery, type SearchConstraint, searchConstraintSchema } from "@shelfwise/shared";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { ExamplePrompts } from "@/components/shop/ExamplePrompts";
import { RememberSearch } from "@/components/shop/search/RememberSearch";
import { SearchResultsView } from "@/components/shop/search/SearchResultsView";
import { SearchBar } from "@/components/shop/SearchBar";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";
import { getSearchResults } from "@/lib/server-api";

type SearchParams = Awaited<PageProps<"/search">["searchParams"]>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function parseParams(params: SearchParams) {
  const q = one(params.q)?.trim() ?? "";
  const ignored = (one(params.ignore) ?? "")
    .split(",")
    .map((c) => searchConstraintSchema.safeParse(c.trim()))
    .flatMap((r): SearchConstraint[] => (r.success ? [r.data] : []));
  const page = Number(one(params.page));
  return { q, ignored, page: Number.isInteger(page) && page > 1 ? page : 1 };
}

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const { q } = parseParams(await searchParams);
  return {
    title: q ? `“${q}”` : "Search",
    // Endless query combinations: keep them out of search engines.
    robots: { index: false, follow: true },
  };
}

async function SearchBox({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = parseParams(await searchParams);
  // key: a new search from elsewhere resets the box to the URL's query.
  return (
    <>
      <SearchBar key={q} variant="hero" defaultValue={q} autoFocus={!q} />
      <RememberSearch q={q} />
    </>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q, ignored, page } = parseParams(await searchParams);
  if (!q) {
    return (
      <div className="grid justify-items-center gap-4 py-10 text-center">
        <h2 className="font-serif text-3xl">What are you in the mood for?</h2>
        <p className="max-w-lg text-ink-muted">
          Describe it the way you&apos;d tell a bookseller: a mood, a budget, a length, a language,
          or a book you loved.
        </p>
        <ExamplePrompts className="max-w-2xl" />
      </div>
    );
  }
  const result = await getSearchResults({
    q,
    ignore: ignored.length > 0 ? ignored.join(",") : undefined,
    page,
  });
  // ★ An ISBN the shop has: straight to that edition (CHECKLIST 25.3).
  const [match] = result.items;
  if (match && isbnFromQuery(q)) redirect(routes.book(match.slug));
  return <SearchResultsView result={result} ignored={ignored} />;
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-8">
      <div aria-hidden className="flex flex-wrap gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-7 w-24 rounded-full" />
        <Skeleton className="h-7 w-20 rounded-full" />
      </div>
      <BookGridSkeleton />
    </div>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    // minmax(0, 1fr): a grid column otherwise grows to its widest child's minimum, and
    // the hero search box (input + button) pushed the page 14px past a phone's screen.
    <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="sr-only">Search</h1>
        <Suspense fallback={<SearchBar variant="hero" />}>
          <SearchBox searchParams={searchParams} />
        </Suspense>
      </div>
      <SectionErrorBoundary title="Search didn't work this time">
        <Suspense fallback={<ResultsSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
