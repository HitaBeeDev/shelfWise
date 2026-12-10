import { orderNumberSchema } from "@shelfwise/shared";

import { MissingOrderNote } from "@/components/shop/checkout/MissingOrderNote";
import { RetryPayment } from "@/components/shop/checkout/RetryPayment";
import { firstParam } from "@/lib/first-param";

type SearchParams = PageProps<"/[lang]/checkout/pay">["searchParams"];

export async function RetryPaymentFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const parsed = orderNumberSchema.safeParse(firstParam((await searchParams).order));
  if (!parsed.success) return <MissingOrderNote />;
  return <RetryPayment orderNumber={parsed.data} />;
}
