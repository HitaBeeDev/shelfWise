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

/**
 * ★ Checkout, "ALMOST yours.": a focused page under its own header. A compact masthead
 * (the edition's black grotesk + italic serif with the vermilion stop, well under the
 * homepage's size), then the steps and the order. The heading still says "Checkout" to
 * screen readers. See docs/DESIGN.md "Checkout".
 */
export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <header className="grid gap-1.5 pt-6 pb-6 md:pt-8 md:pb-8">
        <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
          <T k="checkoutPage.kicker" />
          <span aria-hidden className="px-1.5 font-normal">
            /
          </span>
          <T k="checkoutPage.chapter" />
        </p>
        <h1 className="text-[clamp(2.25rem,1.7rem+1.6vw,3.25rem)] leading-[0.95] tracking-[-0.04em] text-ink">
          <span className="sr-only">
            <T k="checkoutPage.title" />:{" "}
          </span>
          <span className="font-black uppercase">
            <T k="checkoutPage.almost" />
          </span>{" "}
          <em className="pr-[0.06em] font-editorial text-[1.1em] font-normal italic">
            <T k="checkoutPage.yours" />
            <span className="text-vermilion">.</span>
          </em>
        </h1>
      </header>
      <CheckoutView />
    </div>
  );
}
