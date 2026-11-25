import { coverImageUrl, type Language, type ProductSummary } from "@shelfwise/shared";
import Image from "next/image";
import Link from "next/link";

import { formatCents } from "@/components/shop/PriceTag";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { homeBooks } from "./home-books";

/** Thicker books stand a little taller: height follows the page count, within limits. */
function heightFor(pages: number | null) {
  const t = Math.min(Math.max((pages ?? 300) - 120, 0), 480) / 480;
  return 82 + t * 18; // % of the tallest slot
}

/** The handwritten-card tilt of a bookshop shelf talker, fixed per position. */
const TILT = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "-rotate-[0.5deg]"] as const;

/**
 * ★ The hero's bookcase: real, in-stock books from the catalog standing on two shelves,
 * each with a shelf talker (the little card an independent bookshop clips under a book)
 * giving its price and stock. Every book links to its page. Phones show one shelf of three.
 */
export async function HeroShelf({ language }: { language: Language }) {
  const { shelf } = await homeBooks(language);
  const rows = [shelf.slice(0, 5), shelf.slice(5, 10)].filter((row) => row.length > 0);
  return (
    <div className="grid gap-7">
      {rows.map((row, r) => (
        <ShelfRow
          key={r}
          books={row}
          priority={language === "en" && r === 0}
          tiltOffset={r * 2}
          className={r > 0 ? "hidden sm:grid" : undefined}
        />
      ))}
    </div>
  );
}

function ShelfRow({
  books,
  priority,
  tiltOffset,
  className,
}: {
  books: ProductSummary[];
  priority: boolean;
  tiltOffset: number;
  className?: string;
}) {
  // Phones show the first three of a row.
  const slot = (i: number) => cn("min-w-0 flex-1", i >= 3 && "hidden sm:block");
  return (
    <div className={cn("grid", className)}>
      <ul className="flex items-end gap-[4%] px-[4%]">
        {books.map((book, i) => {
          const src = coverImageUrl({ coverUrl: book.coverUrl, coverId: book.coverId }, "L");
          return (
            <li key={book.id} className={slot(i)}>
              <Link
                href={routes.book(book.slug)}
                className="group relative block aspect-[2/3] w-full rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <span
                  className="absolute inset-x-0 bottom-0 block transition-transform duration-300 ease-page group-hover:-translate-y-1.5 motion-reduce:transition-none"
                  style={{ height: `${heightFor(book.pages)}%` }}
                >
                  {src && (
                    <Image
                      src={src}
                      alt={`${book.title} by ${book.authorNames}, ${formatCents(book.priceCents)}, ${book.stock <= 3 ? `only ${book.stock} left` : "in stock"}`}
                      fill
                      sizes="(min-width: 1280px) 104px, (min-width: 640px) 14vw, 28vw"
                      priority={priority}
                      className="object-contain object-bottom drop-shadow-[0_6px_8px_rgb(var(--shadow-color)/0.3)]"
                    />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {/* The ledge the books stand on. */}
      <div
        aria-hidden
        className="h-2.5 rounded-[2px] bg-line-strong shadow-[0_10px_18px_-6px_rgb(var(--shadow-color)/0.35)]"
      />
      {/* Shelf talkers clipped under each book: decorative repeats of the price and stock
          the cover link already names, so hidden from assistive tech. */}
      <div aria-hidden className="flex gap-[4%] px-[4%] pt-2">
        {books.map((book, i) => {
          const low = book.stock <= 3;
          return (
            <div key={book.id} className={slot(i)}>
              <div
                className={cn(
                  "mx-auto grid w-[94%] justify-items-center rounded-xs border border-line bg-surface px-1 py-1 text-center shadow-sm",
                  TILT[(i + tiltOffset) % TILT.length],
                )}
              >
                <span className="text-sm font-semibold text-ink tabular-nums">
                  {formatCents(book.priceCents)}
                </span>
                <span
                  className={cn(
                    "text-[0.75rem] leading-tight",
                    low ? "text-warning" : "text-success",
                  )}
                >
                  {low ? `Only ${book.stock} left` : "In stock"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
