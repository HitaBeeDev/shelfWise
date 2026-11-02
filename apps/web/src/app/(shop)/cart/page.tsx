import type { Metadata } from "next";

import { CartContents } from "@/components/shop/cart/CartContents";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
};

/** The cart lives on the server (guest cookie or account) and is read on the client. */
export default function CartPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6">
      <h1 className="font-serif text-4xl tracking-tight">Your cart</h1>
      <CartContents layout="page" />
    </div>
  );
}
