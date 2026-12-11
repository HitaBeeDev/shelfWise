import { isbnFromQuery } from "@shelfwise/shared";
import { redirect } from "next/navigation";

import { SearchEmptyState } from "@/components/shop/search/SearchEmptyState";
import { SearchResultsView } from "@/components/shop/search/SearchResultsView/SearchResultsView";
import { getLang } from "@/i18n/server/get-lang";
import { routes } from "@/lib/routes";
import { parseSearchParams } from "@/lib/search-params";
import { getSearchResults } from "@/lib/server-api/get-search-results";

type SearchResultsFromParamsProps = Pick<PageProps<"/[lang]/search">, "params" | "searchParams">;

export async function SearchResultsFromParams({
  params,
  searchParams,
}: SearchResultsFromParamsProps) {
  const { q, ignored, page } = parseSearchParams(await searchParams);
  const lang = await getLang(params);
  if (!q) return <SearchEmptyState />;
  const result = await getSearchResults({
    q,
    ignore: ignored.length > 0 ? ignored.join(",") : undefined,
    page,
  });
  const [match] = result.items;
  if (match && isbnFromQuery(q)) redirect(routes.book(match.slug));
  return <SearchResultsView lang={lang} result={result} ignored={ignored} />;
}
