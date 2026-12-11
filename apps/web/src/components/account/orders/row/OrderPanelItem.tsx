"use client";

import type { Order } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function OrderPanelItem({ item }: { item: Order["items"][number] }) {
  const t = useT();
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-4 py-2.5 first:pt-0">
      <BookCover
        title={item.title}
        authorNames={item.authorNames}
        coverId={item.coverId}
        sizes="40px"
        coverSize="M"
      />
      <span className="grid min-w-0 gap-0.5">
        {item.productSlug ? (
          <Link
            href={routes.book(item.productSlug)}
            className="truncate font-editorial text-lg leading-tight italic underline decoration-transparent underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {item.title}
          </Link>
        ) : (
          <span className="truncate font-editorial text-lg leading-tight italic">{item.title}</span>
        )}
        <span className="truncate text-xs text-ink-muted">
          {item.authorNames} · {t(`format.${item.format}`)}
          {item.quantity > 1 && ` · ${t("archive.qty", { count: item.quantity })}`}
        </span>
      </span>
      <span className="text-sm tabular-nums">{formatCents(item.lineTotalCents)}</span>
    </li>
  );
}
