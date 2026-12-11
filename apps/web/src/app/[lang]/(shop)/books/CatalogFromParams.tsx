import { CatalogView } from "@/components/shop/catalog/CatalogView/CatalogView";
import { getLang } from "@/i18n/server/get-lang";

type CatalogFromParamsProps = Pick<PageProps<"/[lang]/books">, "params" | "searchParams">;

export async function CatalogFromParams({ params, searchParams }: CatalogFromParamsProps) {
  const [lang, query] = await Promise.all([getLang(params), searchParams]);
  return <CatalogView lang={lang} searchParams={query} />;
}
