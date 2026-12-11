import type { Metadata } from "next";

import { getServerT } from "@/i18n/server/get-server-t";
import { parseSearchParams } from "@/lib/search-params";

type SearchPageProps = PageProps<"/[lang]/search">;

export async function generateSearchMetadata({
  params,
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const { q } = parseSearchParams(await searchParams);
  const t = await getServerT(params);
  return {
    title: q ? `“${q}”` : t("search.meta"),
    // Endless query combinations: keep them out of search engines.
    robots: { index: false, follow: true },
  };
}
