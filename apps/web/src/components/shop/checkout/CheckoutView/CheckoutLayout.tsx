"use client";

import {
  amountDue,
  type Cart,
  type CheckoutInput,
  type CheckoutResponse,
  orderTotals,
} from "@shelfwise/shared";

import { useWallet } from "@/components/account/use-wallet";

import { CheckoutForm } from "../CheckoutForm/CheckoutForm";
import { CodesPanel } from "../CodesPanel/CodesPanel";
import { MobileSummaryBar } from "../MobileSummaryBar";
import { OrderSummary } from "../OrderSummary/OrderSummary";
import { OrderPayment } from "./OrderPayment";
import type { useCheckoutQuote } from "./use-checkout-quote";
import { useCreateOrder } from "./use-create-order";

interface CheckoutLayoutProps {
  cart: Cart;
  pricing: ReturnType<typeof useCheckoutQuote>;
  order: CheckoutResponse | null;
  details: CheckoutInput | null;
  onCreated: (order: CheckoutResponse, details: CheckoutInput) => void;
  onEditDetails: () => void;
  refetchCart: () => void;
}

export function CheckoutLayout({
  cart,
  pricing,
  order,
  details,
  onCreated,
  onEditDetails,
  refetchCart,
}: CheckoutLayoutProps) {
  const wallet = useWallet();
  const createOrder = useCreateOrder({ cart, codes: pricing.codes, refetchCart, onCreated });
  const totals = pricing.priced?.totals ?? orderTotals(cart.subtotalCents, pricing.method);
  const summary = (
    <OrderSummary
      cart={cart}
      method={pricing.method}
      quote={pricing.priced}
      updating={pricing.updating}
      codes={
        <CodesPanel
          codes={pricing.codes}
          onChange={pricing.setCodes}
          quote={pricing.quote.data}
          storeCreditCents={wallet.data?.storeCreditCents ?? 0}
          locked={order !== null}
        />
      }
    />
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(20rem,1fr)] lg:gap-0">
      <MobileSummaryBar dueCents={amountDue(totals)}>{summary}</MobileSummaryBar>
      <div className="min-w-0 lg:pr-12 xl:pr-16">
        <CheckoutForm
          subtotalCents={cart.subtotalCents}
          items={cart.items}
          totals={totals}
          promoCode={pricing.priced?.promo?.code}
          onMethodChange={pricing.setMethod}
          onComplete={createOrder}
          onEditDetails={onEditDetails}
          paymentProvider={order?.paymentProvider}
          payment={order && details && <OrderPayment order={order} details={details} />}
        />
      </div>
      <div className="hidden lg:block lg:border-l lg:border-line lg:pl-10 xl:pl-12">{summary}</div>
    </div>
  );
}
