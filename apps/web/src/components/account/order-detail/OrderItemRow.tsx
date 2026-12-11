"use client";

import { type Order, orderChangeWindow } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { GiftNote } from "@/components/shop/gift/GiftNote/GiftNote";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { CancelLineButton } from "../OrderActions/CancelLineButton";

export function OrderItemRow({ order, item }: { order: Order; item: Order["items"][number] }) {
  const t = useT();
  return (
    <li className="grid grid-cols-[3rem_1fr_auto] items-center gap-4 p-3">
      <BookCover
        title={item.title}
        authorNames={item.authorNames}
        coverId={item.coverId}
        sizes="48px"
        coverSize="M"
      />
      <div className="min-w-0">
        {item.productSlug ? (
          <Link
            href={routes.book(item.productSlug)}
            className="line-clamp-1 font-serif text-ink hover:underline"
          >
            {item.title}
          </Link>
        ) : (
          // The edition was deleted: the snapshot stays, the book page doesn't.
          <p className="line-clamp-1 font-serif text-ink">{item.title}</p>
        )}
        <p className="truncate text-xs text-ink-muted">
          {item.authorNames} · {t(`format.${item.format}.label`)} · {item.quantity} ×{" "}
          {formatCents(item.unitPriceCents)}
        </p>
        <GiftNote gift={item.gift} className="mt-1" />
        {orderChangeWindow(order.status).canCancel && order.items.length > 1 && (
          <CancelLineButton order={order} itemId={item.id} title={item.title} />
        )}
      </div>
      <span className="text-sm tabular-nums">{formatCents(item.lineTotalCents)}</span>
    </li>
  );
}
