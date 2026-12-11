import { RememberSearch } from "@/components/shop/search/RememberSearch";
import { SearchBar } from "@/components/shop/SearchBar/SearchBar";
import { parseSearchParams } from "@/lib/search-params";

type SearchParams = PageProps<"/[lang]/search">["searchParams"];

export async function SearchBoxFromSearchParams({ searchParams }: { searchParams: SearchParams }) {
  const { q } = parseSearchParams(await searchParams);
  // key: a new search from elsewhere resets the box to the URL's query.
  return (
    <>
      <SearchBar key={q} variant="hero" defaultValue={q} autoFocus={!q} />
      <RememberSearch q={q} />
    </>
  );
}
