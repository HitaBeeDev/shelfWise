import type { Metadata } from "next";

import { CheckoutView } from "@/components/shop/checkout/CheckoutView";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6">
      <h1 className="font-serif text-4xl tracking-tight">Checkout</h1>
      <CheckoutView />
    </div>
  );
}
