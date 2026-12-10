import type { Metadata } from "next";

import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { getSeries } from "@/lib/server-api";

type Params = PageProps<"/[lang]/series/[slug]">["params"];

export async function generateSeriesMetadata({ params }: { params: Params }): Promise<Metadata> {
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
