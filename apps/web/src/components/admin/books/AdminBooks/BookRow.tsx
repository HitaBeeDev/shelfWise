import type { EndpointResponse } from "@shelfwise/shared";
import Link from "next/link";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/order-status/format-date";
import { FORMAT_LABEL, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function BookRow({ book }: { book: EndpointResponse<"admin.books.list">["items"][number] }) {
  return (
    <tr className="hover:bg-surface-sunken">
      <th scope="row" className="px-4 py-2.5 font-normal">
        <div className="flex items-center gap-3">
          <BookCover
            title={book.title}
            authorNames={book.authorNames}
            coverId={book.coverId}
            imageUrl={book.coverUrl}
            genreSlug={book.genre.slug}
            sizes="32px"
            coverSize="M"
            className="w-8 shrink-0"
          />
          <div className="grid min-w-0 gap-0.5">
            <Link
              href={routes.admin.book(book.id)}
              className="truncate font-medium text-ink underline-offset-4 hover:underline"
            >
              {book.title}
            </Link>
            <span className="truncate text-xs text-ink-muted">{book.authorNames}</span>
          </div>
        </div>
      </th>
      <td className="px-4 py-2.5 font-mono text-xs">{book.isbn}</td>
      <td className="px-4 py-2.5">{FORMAT_LABEL[book.format]}</td>
      <td className="px-4 py-2.5 text-right tabular-nums">{formatCents(book.priceCents)}</td>
      <td
        className={cn(
          "px-4 py-2.5 text-right tabular-nums",
          book.stock === 0 && "font-medium text-danger",
        )}
      >
        {book.stock}
      </td>
      <td className="px-4 py-2.5">
        {book.isActive ? (
          <Badge variant="success">Active</Badge>
        ) : (
          <Badge variant="outline">Inactive</Badge>
        )}
      </td>
      <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">{formatDate(book.updatedAt)}</td>
    </tr>
  );
}
