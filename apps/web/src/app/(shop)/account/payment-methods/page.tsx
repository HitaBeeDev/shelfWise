import type { Metadata } from "next";

import { PaymentMethods } from "@/components/account/PaymentMethods";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = {
  title: "Payment methods",
  robots: { index: false, follow: false },
};

export default function PaymentMethodsPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Payment methods</h1>
        <p className="max-w-2xl text-ink-muted">
          Cards and bank accounts you saved at checkout. We keep only what you see here: never a
          full card number or security code. Demo shop: nothing is ever charged.
        </p>
      </div>
      <PaymentMethods />
    </div>
  );
}
