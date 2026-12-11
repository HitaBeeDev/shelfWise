import { notFound } from "next/navigation";

import { SeriesJsonLd } from "@/components/seo/SeriesJsonLd/SeriesJsonLd";
import { SeriesView } from "@/components/shop/series/SeriesView/SeriesView";
import { getLang } from "@/i18n/server/get-lang";
import { getSeries } from "@/lib/server-api/get-series";

type SeriesFromParamsProps = Pick<PageProps<"/[lang]/series/[slug]">, "params" | "searchParams">;

export async function SeriesFromParams({ params, searchParams }: SeriesFromParamsProps) {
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
