import { SHIPPING, SHIPPING_COUNTRIES } from "@shelfwise/shared";
import type { Metadata } from "next";

import { formatCents } from "@/components/shop/PriceTag";

export const metadata: Metadata = {
  title: "Prices & shipping",
  description:
    "Why new books cost the same everywhere in Germany, why prices include 7% VAT, and what shipping costs.",
};

const countries = SHIPPING_COUNTRIES.map((c) => c.name)
  .join(", ")
  .replace(/, ([^,]*)$/, " and $1");

/**
 * "About our prices", linked from every price (PriceTag). Shipping rates come from the
 * shared SHIPPING rule, the same one checkout charges.
 */
export default function PricesPage() {
  const standard = SHIPPING.STANDARD;
  const express = SHIPPING.EXPRESS;

  return (
    <article className="mx-auto grid w-full max-w-2xl gap-10 px-4 py-14 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Prices &amp; shipping</h1>
        <p className="text-lg text-ink-muted">
          Why a book costs the same here as in any other German bookshop, and what you pay on top.
        </p>
      </header>

      <section aria-labelledby="fixed" className="grid gap-3">
        <h2 id="fixed" className="font-serif text-2xl">
          Fixed book prices{" "}
          <span lang="de" className="text-ink-muted">
            (Buchpreisbindung)
          </span>
        </h2>
        <p>
          In Germany, the publisher sets the price of every new book, and every shop must sell it at
          exactly that price. This is the Book Price Fixing Act (
          <span lang="de">Buchpreisbindungsgesetz</span>). It keeps small independent bookshops able
          to compete with large retailers, so a town can keep its bookshop.
        </p>
        <p>
          That is why Shelfwise never shows sale prices, never crosses out a price, and has no
          discount codes for new books.
        </p>
        <p className="text-sm text-ink-muted">
          A publisher can change a book&apos;s price (for example when the paperback comes out). If
          that happens while a book is in your cart, we show you the old and the new price.
        </p>
      </section>

      <section aria-labelledby="vat" className="grid gap-3">
        <h2 id="vat" className="font-serif text-2xl">
          7% VAT, already included{" "}
          <span lang="de" className="text-ink-muted">
            (inkl. 7% MwSt.)
          </span>
        </h2>
        <p>
          Books are taxed at the reduced VAT rate of 7% in Germany, not the usual 19%. Every price
          you see already includes it: what is on the price tag is what you pay for the book.
        </p>
        <p>
          At checkout and on your invoice we show how much of the total is VAT (
          <span lang="de">&ldquo;darin enthalten 7% MwSt.&rdquo;</span>). It is part of the total,
          never added on top.
        </p>
      </section>

      <section id="shipping" aria-labelledby="shipping-heading" className="grid scroll-mt-24 gap-3">
        <h2 id="shipping-heading" className="font-serif text-2xl">
          Shipping{" "}
          <span lang="de" className="text-ink-muted">
            (zzgl. Versand)
          </span>
        </h2>
        <p>Shipping is added at checkout, and you see it before you pay. We ship to {countries}.</p>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Shipping options and prices</caption>
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th scope="col" className="py-2 font-medium">
                Method
              </th>
              <th scope="col" className="py-2 font-medium">
                Delivery
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Price
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <th scope="row" className="py-2 font-medium">
                Standard
              </th>
              <td className="py-2">{standard.days}</td>
              <td className="py-2 text-right tabular-nums">
                {formatCents(standard.cents)}, free from {formatCents(standard.freeFromCents)}
              </td>
            </tr>
            <tr>
              <th scope="row" className="py-2 font-medium">
                Express
              </th>
              <td className="py-2">{express.days}</td>
              <td className="py-2 text-right tabular-nums">{formatCents(express.cents)}</td>
            </tr>
          </tbody>
        </table>
        <p className="rounded-sm bg-warning-soft px-3 py-2 text-sm">
          <strong>Demo shop:</strong> payments are Stripe test mode and nothing is actually shipped.
        </p>
      </section>
    </article>
  );
}
