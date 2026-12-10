import { CatalogView } from "@/components/shop/catalog/CatalogView";
import { getLang } from "@/i18n/server";

type CatalogFromParamsProps = Pick<PageProps<"/[lang]/books">, "params" | "searchParams">;

export async function CatalogFromParams({ params, searchParams }: CatalogFromParamsProps) {
  const [lang, query] = await Promise.all([getLang(params), searchParams]);
  return <CatalogView lang={lang} searchParams={query} />;
}
