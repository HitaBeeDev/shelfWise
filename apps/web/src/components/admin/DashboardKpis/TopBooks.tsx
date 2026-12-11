"use client";

import type { AdminKpis } from "@shelfwise/shared";
import Link from "next/link";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { EmptyState } from "@/components/ui/EmptyState";
import { routes } from "@/lib/routes";

import { plural } from "./plural";

export function TopBooks({ books }: { books: AdminKpis["topBooks"] }) {
  if (books.length === 0) {
    return (
      <EmptyState
        title="No sales yet"
        description="Books sold in the last 30 days show up here, best sellers first."
      />
    );
  }
  return (
    <ol className="divide-y divide-line rounded-md border border-line bg-surface">
      {books.map(({ product, unitsSold, revenueCents }, i) => (
        <li key={product.id} className="flex items-center gap-4 px-4 py-3">
          <span className="w-5 text-right font-mono text-sm text-ink-muted tabular-nums">
            {i + 1}
          </span>
          <BookCover
            title={product.title}
            authorNames={product.authorNames}
            coverId={product.coverId}
            imageUrl={product.coverUrl}
            genreSlug={product.genre?.slug}
            sizes="40px"
            coverSize="M"
            className="w-10 shrink-0"
          />
          <div className="grid min-w-0 flex-1 gap-0.5">
            <Link
              href={routes.book(product.slug)}
              className="truncate font-medium text-ink underline-offset-4 hover:underline"
            >
              {product.title}
            </Link>
            <span className="truncate text-sm text-ink-muted">{product.authorNames}</span>
          </div>
          <div className="grid shrink-0 gap-0.5 text-right">
            <span className="font-medium tabular-nums">{formatCents(revenueCents)}</span>
            <span className="text-sm text-ink-muted tabular-nums">
              {plural(unitsSold, "copy", "copies")}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
