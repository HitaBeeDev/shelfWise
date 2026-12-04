import { SHIPPING, SHIPPING_COUNTRIES } from "@shelfwise/shared";
import type { Metadata } from "next";

import { PortfolioNote } from "@/components/shop/PortfolioNote";
import { formatCents } from "@/components/shop/PriceTag";
import { ShippingCountries } from "@/components/shop/ShippingCountries";
import { RichT, T } from "@/i18n/client";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";

export async function generateMetadata({ params }: PageProps<"/[lang]/prices">): Promise<Metadata> {
  const t = await getServerT(params);
  return publicPageMetadata(routes.prices(), await getLang(params), {
    title: t("prices.meta"),
    description: t("prices.description"),
  });
}

const de = <span lang="de" />;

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
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="prices.title" />
        </h1>
        <p className="text-lg text-ink-muted">
          <T k="prices.lead" />
        </p>
        <PortfolioNote k="prices.portfolio" />
      </header>

      <section aria-labelledby="fixed" className="grid gap-3">
        <h2 id="fixed" className="font-serif text-2xl">
          <T k="prices.fixed" />{" "}
          <span lang="de" className="text-ink-muted">
            <T k="prices.fixedTerm" />
          </span>
        </h2>
        <p>
          <RichT k="prices.fixed1" tags={{ de }} />
        </p>
        <p>
          <T k="prices.fixed2" />
        </p>
        <p className="text-sm text-ink-muted">
          <T k="prices.fixed3" />
        </p>
      </section>

      <section aria-labelledby="vat" className="grid gap-3">
        <h2 id="vat" className="font-serif text-2xl">
          <T k="prices.vat" />{" "}
          <span lang="de" className="text-ink-muted">
            <T k="prices.vatTerm" />
          </span>
        </h2>
        <p>
          <T k="prices.vat1" />
        </p>
        <p>
          <RichT k="prices.vat2" tags={{ de }} />
        </p>
      </section>

      <section id="shipping" aria-labelledby="shipping-heading" className="grid gap-3">
        <h2 id="shipping-heading" className="font-serif text-2xl">
          <T k="prices.shipping" />{" "}
          <span lang="de" className="text-ink-muted">
            <T k="prices.shippingTerm" />
          </span>
        </h2>
        <p>
          <ShippingCountries codes={SHIPPING_COUNTRIES.map((c) => c.code)} />
        </p>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            <T k="prices.caption" />
          </caption>
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th scope="col" className="py-2 font-medium">
                <T k="prices.method" />
              </th>
              <th scope="col" className="py-2 font-medium">
                <T k="prices.delivery" />
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                <T k="prices.price" />
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <th scope="row" className="py-2 font-medium">
                <T k="prices.standard" />
              </th>
              <td className="py-2">
                <T k="shipMethod.days.STANDARD" />
              </td>
              <td className="py-2 text-right tabular-nums">
                <T
                  k="prices.freeFrom"
                  vars={{
                    price: formatCents(standard.cents),
                    free: formatCents(standard.freeFromCents),
                  }}
                />
              </td>
            </tr>
            <tr>
              <th scope="row" className="py-2 font-medium">
                <T k="prices.express" />
              </th>
              <td className="py-2">
                <T k="shipMethod.days.EXPRESS" />
              </td>
              <td className="py-2 text-right tabular-nums">{formatCents(express.cents)}</td>
            </tr>
          </tbody>
        </table>
        <p className="rounded-sm bg-warning-soft px-3 py-2 text-sm">
          <RichT k="prices.demo" tags={{ b: <strong /> }} />
        </p>
      </section>
    </article>
  );
}
