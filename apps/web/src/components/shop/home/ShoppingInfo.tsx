"use client";

import { SHIPPING, SHIPPING_COUNTRIES, WITHDRAWAL_DAYS } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag";
import { useLang, useT } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/config";

/** What a shopper wants to know before buying, from the same constants checkout uses. */
const FACTS = ["delivery", "prices", "returns", "demo"] as const;

/**
 * ★ The practical details, as a compact editorial index on paper: four numbered notes
 * (small vermilion numbers, a clear heading, the plain facts)
 * between hairline rules, four across on desktop, two on tablets, one on phones.
 */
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
    <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
      {FACTS.map((key, i) => (
        <li key={key} className="grid content-start gap-2 border-t border-ink/20 pt-4">
          <p
            aria-hidden
            className="text-xs font-bold tracking-[0.02em] text-vermilion-deep tabular-nums"
          >
            {String(i + 1).padStart(2, "0")}
          </p>
          <h3 className="text-[1.0625rem] leading-tight font-semibold text-ink">
            {t(`info.${key}.title`)}
          </h3>
          <p className="text-sm leading-normal text-pretty text-ink-muted">
            {t(`info.${key}.body`, vars)}
          </p>
        </li>
      ))}
    </ul>
  );
}
