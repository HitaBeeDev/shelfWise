import type { Metadata } from "next";

import { CheckoutView } from "@/components/shop/checkout/CheckoutView";
import { T } from "@/i18n/client";
import { getServerT } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("checkoutPage.title"), robots: { index: false, follow: false } };
}

export default function CheckoutPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6">
      <h1 className="font-serif text-4xl tracking-tight">
        <T k="checkoutPage.title" />
      </h1>
      <CheckoutView />
    </div>
  );
}
