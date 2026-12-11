import { OrderArchive } from "@/components/account/orders/OrderArchive";
import { parseOrderFilters } from "@/lib/order-filters/parse-order-filters";
import { parsePageParam } from "@/lib/page-param";

type SearchParams = PageProps<"/[lang]/account/orders">["searchParams"];

export async function OrderArchiveFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  return <OrderArchive page={parsePageParam(params.page)} filters={parseOrderFilters(params)} />;
}
