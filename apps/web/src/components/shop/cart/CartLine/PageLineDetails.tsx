"use client";

import type { CartItem } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function PageLineDetails({ item }: { item: CartItem }) {
  const t = useT();
  const { product } = item;
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <Link
          href={routes.book(product.slug)}
          className="line-clamp-2 font-serif leading-snug text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {product.title}
        </Link>
        <p className="truncate text-sm text-ink-muted">{product.authorNames}</p>
        <p className="text-xs text-ink-muted">
          {t(`format.${product.format}.label`)} ·{" "}
          {t("line.each", { price: formatCents(item.unitPriceCents) })}
        </p>
      </div>
      <p className="shrink-0 font-serif font-semibold text-ink tabular-nums">
        {item.notice === "OUT_OF_STOCK" ? "–" : formatCents(item.lineTotalCents)}
      </p>
    </div>
  );
}
