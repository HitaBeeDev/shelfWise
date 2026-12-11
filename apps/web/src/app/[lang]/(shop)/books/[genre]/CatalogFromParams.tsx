import { CatalogView } from "@/components/shop/catalog/CatalogView/CatalogView";
import { getLang } from "@/i18n/server/get-lang";

type CatalogFromParamsProps = Pick<PageProps<"/[lang]/books/[genre]">, "params" | "searchParams">;

export async function CatalogFromParams({ params, searchParams }: CatalogFromParamsProps) {
  const [{ genre }, lang, query] = await Promise.all([params, getLang(params), searchParams]);
  return <CatalogView lang={lang} genreSlug={genre} searchParams={query} />;
}
