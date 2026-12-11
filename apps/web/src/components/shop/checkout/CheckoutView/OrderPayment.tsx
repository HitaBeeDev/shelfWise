import { amountDue, type CheckoutInput, type CheckoutResponse } from "@shelfwise/shared";

import { routes } from "@/lib/routes";

import { PaymentStep } from "../PaymentStep/PaymentStep";

export function OrderPayment({
  order,
  details,
}: {
  order: CheckoutResponse;
  details: CheckoutInput;
}) {
  const billing = details.billingAddress ?? details.shippingAddress;
  return (
    <PaymentStep
      provider={order.paymentProvider}
      clientSecret={order.clientSecret}
      // What gift cards don't pay.
      amountCents={amountDue(order.totals)}
      currency="EUR"
      returnUrl={`${routes.checkoutConfirmation()}?order=${encodeURIComponent(order.orderNumber)}`}
      // Stripe gets the billing address: the separate one, else the shipping one.
      billingDetails={{ email: details.email, name: billing.fullName, address: billing }}
    />
  );
}
