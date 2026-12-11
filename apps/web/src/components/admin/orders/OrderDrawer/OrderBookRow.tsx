import type { Order } from "@shelfwise/shared";
import Link from "next/link";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { GiftNote } from "@/components/shop/gift/GiftNote/GiftNote";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { FORMAT_LABEL, routes } from "@/lib/routes";

export function OrderBookRow({ item }: { item: Order["items"][number] }) {
  return (
    <li className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 p-2.5">
      <BookCover
        title={item.title}
        authorNames={item.authorNames}
        coverId={item.coverId}
        sizes="40px"
        coverSize="M"
      />
      <div className="min-w-0">
        {item.productSlug ? (
          <Link
            href={routes.book(item.productSlug)}
            className="line-clamp-1 text-ink hover:underline"
          >
            {item.title}
          </Link>
        ) : (
          // The edition was deleted: the snapshot stays, the book page doesn't.
          <p className="line-clamp-1 text-ink">{item.title}</p>
        )}
        <p className="truncate text-xs text-ink-muted">
          {FORMAT_LABEL[item.format]} · ISBN {item.isbn} · {item.quantity} ×{" "}
          {formatCents(item.unitPriceCents)}
        </p>
        <GiftNote gift={item.gift} className="mt-1" />
      </div>
      <span className="tabular-nums">{formatCents(item.lineTotalCents)}</span>
    </li>
  );
}
