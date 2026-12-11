import type { InventoryRow } from "@shelfwise/shared";
import Link from "next/link";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Badge } from "@/components/ui/Badge";
import { routes } from "@/lib/routes";

import type { Query } from "./AdminInventory.types";
import { RestockCell } from "./RestockCell";
import { stockLevel } from "./stock-level";
import { ThresholdCell } from "./ThresholdCell";

interface StockRowProps {
  row: InventoryRow;
  query: Query;
}

export function StockRow({ row, query }: StockRowProps) {
  const level = stockLevel(row);
  return (
    <tr>
      <th scope="row" className="px-4 py-2 font-normal">
        <div className="flex items-center gap-3">
          <BookCover
            title={row.title}
            authorNames={row.authorNames}
            coverId={row.coverId}
            imageUrl={row.coverUrl}
            genreSlug={row.genre.slug}
            sizes="32px"
            coverSize="M"
            className="w-8 shrink-0"
          />
          <div className="grid min-w-0 gap-0.5">
            <Link
              href={routes.admin.book(row.id)}
              className="truncate font-medium text-ink underline-offset-4 hover:underline"
            >
              {row.title}
            </Link>
            <span className="truncate font-mono text-xs text-ink-muted">{row.isbn}</span>
          </div>
        </div>
      </th>
      <td className="px-4 py-2 text-right">
        <span className="inline-flex items-center gap-2">
          <Badge variant={level.tone}>{level.label}</Badge>
          <span className="w-10 text-base font-medium tabular-nums">{row.stock}</span>
        </span>
      </td>
      <td className="px-4 py-2 text-right text-ink-muted tabular-nums">{row.reserved || "–"}</td>
      <td className="px-4 py-2">
        {/* key: reset the field when the saved value changes */}
        <ThresholdCell key={row.lowStockThreshold} row={row} query={query} />
      </td>
      <td className="px-4 py-2">
        <RestockCell row={row} query={query} />
      </td>
    </tr>
  );
}
