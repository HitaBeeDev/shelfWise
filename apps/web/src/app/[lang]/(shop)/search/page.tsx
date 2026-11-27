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
import { T } from "@/i18n/client";
import { getLang, getServerT } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { getSearchResults } from "@/lib/server-api";

type SearchParams = Awaited<PageProps<"/[lang]/search">["searchParams"]>;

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

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[lang]/search">): Promise<Metadata> {
  const { q } = parseParams(await searchParams);
  const t = await getServerT(params);
  return {
    title: q ? `“${q}”` : t("search.meta"),
    // Endless query combinations: keep them out of search engines.
    robots: { index: false, follow: true },
  };
}

async function SearchBox({ searchParams }: Pick<PageProps<"/[lang]/search">, "searchParams">) {
  const { q } = parseParams(await searchParams);
  // key: a new search from elsewhere resets the box to the URL's query.
  return (
    <>
      <SearchBar key={q} variant="hero" defaultValue={q} autoFocus={!q} />
      <RememberSearch q={q} />
    </>
  );
}

async function Results({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { q, ignored, page } = parseParams(await searchParams);
  const lang = await getLang(params);
  if (!q) {
    return (
      <div className="grid justify-items-center gap-4 py-10 text-center">
        <h2 className="font-serif text-3xl">
          <T k="search.empty.title" />
        </h2>
        <p className="max-w-lg text-ink-muted">
          <T k="search.empty.body" />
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
  return <SearchResultsView lang={lang} result={result} ignored={ignored} />;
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
          <SearchBox searchParams={searchParams} />
        </Suspense>
      </div>
      <SectionErrorBoundary title={<T k="search.error" />}>
        <Suspense fallback={<ResultsSkeleton />}>
          <Results params={params} searchParams={searchParams} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
