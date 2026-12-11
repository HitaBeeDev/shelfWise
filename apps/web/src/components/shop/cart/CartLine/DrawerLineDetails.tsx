"use client";

import type { CartItem } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function DrawerLineDetails({ item }: { item: CartItem }) {
  const t = useT();
  const { product } = item;
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <Link
          href={routes.book(product.slug)}
          className="line-clamp-2 text-[0.9375rem] leading-snug font-semibold text-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {product.title}
        </Link>
        <p className="mt-0.5 truncate text-[0.8125rem] text-ink-muted">{product.authorNames}</p>
        <p className="mt-1 text-xs text-ink-muted">
          {t(`format.${product.format}.label`)} · {t(`language.${product.language}`)}
          {item.quantity > 1 && (
            <> · {t("line.each", { price: formatCents(item.unitPriceCents) })}</>
          )}
        </p>
      </div>
      <p className="shrink-0 text-base leading-[1.3] font-medium text-ink tabular-nums">
        {item.notice === "OUT_OF_STOCK" ? "–" : formatCents(item.lineTotalCents)}
      </p>
    </div>
  );
}
