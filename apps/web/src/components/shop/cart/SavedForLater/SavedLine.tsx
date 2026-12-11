"use client";

import type { SavedCartItem } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { LineCover } from "../CartLine/LineCover";
import { SavedLineActions } from "./SavedLineActions";

export function SavedLine({ item }: { item: SavedCartItem }) {
  const t = useT();
  const { product } = item;
  return (
    <li className="grid grid-cols-[4rem_1fr] gap-4 py-4">
      <LineCover product={product} soldOut={!item.available} sizes="64px" />
      <div className="grid min-w-0 content-start gap-1.5">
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
              {t(`format.${product.format}.label`)}
              {item.quantity > 1 && t("saved.copies", { count: item.quantity })}
              {item.gift && t("saved.gift")}
            </p>
          </div>
          <p className="shrink-0 font-serif text-ink tabular-nums">
            {formatCents(item.unitPriceCents)}
          </p>
        </div>
        {!item.available && (
          <p className="rounded-xs bg-danger-soft px-2 py-1 text-xs text-danger">
            {t("saved.soldOut")}
          </p>
        )}
        {item.available && item.previousUnitPriceCents !== null && (
          <p className="rounded-xs bg-warning-soft px-2 py-1 text-xs text-warning">
            {t("saved.priceChanged", {
              was: formatCents(item.previousUnitPriceCents),
              now: formatCents(item.unitPriceCents),
            })}
          </p>
        )}
        <SavedLineActions item={item} />
      </div>
    </li>
  );
}
