import { orderNumberSchema } from "@shelfwise/shared";

import { MissingOrderNote } from "@/components/shop/checkout/MissingOrderNote";
import { OrderConfirmation } from "@/components/shop/checkout/OrderConfirmation/OrderConfirmation";
import { firstParam } from "@/lib/first-param";

type SearchParams = PageProps<"/[lang]/checkout/confirmation">["searchParams"];

export async function ConfirmationFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const parsed = orderNumberSchema.safeParse(firstParam(params.order));
  if (!parsed.success) return <MissingOrderNote />;
  // `redirect_status` is what Stripe appends to the return URL after confirming.
  return (
    <OrderConfirmation
      orderNumber={parsed.data}
      redirectStatus={firstParam(params.redirect_status)}
    />
  );
}
