import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SeriesJsonLd } from "@/components/seo/SeriesJsonLd";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { SeriesView } from "@/components/shop/series/SeriesView";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { getSeries } from "@/lib/server-api";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/series/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getServerT(params);
  const series = await getSeries(slug);
  if (!series) return { title: t("seriesPage.notFound") };
  // One page per series and language: the reading-order view is the same books.
  return publicPageMetadata(routes.series(slug), await getLang(params), {
    title: t("seriesPage.title", { name: series.name }),
    description: t("seriesPage.description", { name: series.name }),
  });
}

async function Series({ params, searchParams }: PageProps<"/[lang]/series/[slug]">) {
  const [{ slug }, lang, query] = await Promise.all([params, getLang(params), searchParams]);
  const series = await getSeries(slug);
  if (!series) notFound();
  return (
    <>
      <SeriesJsonLd series={series} lang={lang} />
      <SeriesView
        lang={lang}
        series={series}
        order={query.order === "reading" ? "reading" : "publication"}
      />
    </>
  );
}

export default function SeriesPage(props: PageProps<"/[lang]/series/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6">
      <SectionErrorBoundary title={<T k="seriesPage.error" />}>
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
