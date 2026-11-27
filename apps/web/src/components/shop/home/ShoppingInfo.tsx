"use client";

import { SHIPPING, SHIPPING_COUNTRIES, WITHDRAWAL_DAYS } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag";
import { Link, useLang, useT } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/config";
import { routes } from "@/lib/routes";

/** What a shopper wants to know before buying, from the same constants checkout uses. */
const FACTS = [
  { key: "delivery", href: routes.shipping() },
  { key: "prices", href: routes.prices() },
  { key: "returns", href: routes.withdrawal() },
  { key: "demo", href: null },
] as const;

export function ShoppingInfo() {
  const t = useT();
  const lang = useLang();
  // Country names and the list ("A, B and C" / "A, B und C") from the browser's Intl data.
  const regions = new Intl.DisplayNames([INTL_LOCALE[lang]], { type: "region" });
  const countries = new Intl.ListFormat(INTL_LOCALE[lang], { type: "conjunction" }).format(
    SHIPPING_COUNTRIES.map((c) => regions.of(c.code) ?? c.name),
  );
  const vars = {
    countries,
    price: formatCents(SHIPPING.STANDARD.cents),
    free: formatCents(SHIPPING.STANDARD.freeFromCents),
    days: WITHDRAWAL_DAYS,
  };
  return (
    <ul className="grid gap-6 border-y border-line py-8 sm:grid-cols-2 lg:grid-cols-4">
      {FACTS.map(({ key, href }) => (
        <li key={key} className="grid content-start gap-1.5">
          <h3 className="text-sm font-semibold text-ink">{t(`info.${key}.title`)}</h3>
          <p className="text-sm text-pretty text-ink-muted">{t(`info.${key}.body`, vars)}</p>
          {href && (
            <Link
              href={href}
              className="justify-self-start text-sm text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t(`info.${key}.link`)}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
