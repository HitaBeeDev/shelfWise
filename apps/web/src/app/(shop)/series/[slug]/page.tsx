import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { SeriesView } from "@/components/shop/series/SeriesView";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/lib/routes";
import { getSeries } from "@/lib/server-api";

export async function generateMetadata({ params }: PageProps<"/series/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const series = await getSeries(slug);
  if (!series) return { title: "Series not found" };
  return {
    title: `${series.name} series`,
    description: `Every ${series.name} book in the shop, in order, with box sets.`,
    // One page per series: the reading-order view is the same books.
    alternates: { canonical: routes.series(slug) },
  };
}

async function Series({ params, searchParams }: PageProps<"/series/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const series = await getSeries(slug);
  if (!series) notFound();
  return (
    <SeriesView series={series} order={query.order === "reading" ? "reading" : "publication"} />
  );
}

export default function SeriesPage(props: PageProps<"/series/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6">
      <SectionErrorBoundary title="Couldn't load this series">
        <Suspense
          fallback={
            <div aria-hidden className="grid gap-10">
              <div className="grid gap-3">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-12 w-80" />
              </div>
              <BookGridSkeleton count={5} />
            </div>
          }
        >
          <Series {...props} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
