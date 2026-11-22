import type { ProductSummary, SeriesDetail } from "@shelfwise/shared";
import Link from "next/link";
import type { ReactNode } from "react";

import { BookCard } from "@/components/shop/BookCard";
import { routes } from "@/lib/routes";
import { formatVolumeNumbers, volumesInOrder } from "@/lib/series";
import { cn } from "@/lib/utils";

import { BuyAllVolumes } from "./BuyAllVolumes";
import { OwnedMark, SeriesOwnedNote } from "./SeriesOwned";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";
const ORDINAL = new Intl.PluralRules("en-GB", { type: "ordinal" });
const SUFFIX: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };
const nth = (n: number) => `${n}${SUFFIX[ORDINAL.select(n)]}`;
const FORMAT = { PAPERBACK: "Paperback", HARDCOVER: "Hardcover" } as const;
const LANGUAGE = { en: "English", de: "Deutsch" } as const;

/** "Also: Hardcover, English" links to a work's other editions under its card. */
function OtherEditions({ books }: { books: ProductSummary[] }) {
  if (books.length < 2) return null;
  return (
    <p className="relative z-10 text-xs text-ink-muted">
      Also:{" "}
      {books.slice(1).map((b, i) => (
        <span key={b.id}>
          {i > 0 && ", "}
          <Link
            href={routes.book(b.slug)}
            className="underline decoration-line-strong underline-offset-2 hover:text-ink"
          >
            {FORMAT[b.format]} {LANGUAGE[b.language]}
          </Link>
        </span>
      ))}
    </p>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <p className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">{children}</p>
  );
}

/**
 * ★ A series page (CHECKLIST 25.5), server-rendered: the volumes with their numbers (in
 * publication or, where it differs, reading order), the numbers the shop doesn't carry
 * with a way to ask for them, box sets and companion books. What the reader owns and
 * "Buy all volumes" are filled in on the client.
 */
export function SeriesView({
  series,
  order,
}: {
  series: SeriesDetail;
  order: "publication" | "reading";
}) {
  const reading = order === "reading" && series.hasReadingOrder;
  const volumes = volumesInOrder(series.volumes, reading ? "reading" : "publication");
  // In publication order a missing number takes its place in the row; its place in the
  // story isn't known, so reading order lists them after.
  const slots = reading
    ? volumes.map((v) => ({ kind: "volume" as const, n: v.position, volume: v }))
    : [
        ...volumes.map((v) => ({ kind: "volume" as const, n: v.position, volume: v })),
        ...series.missing.map((n) => ({ kind: "missing" as const, n, volume: null })),
      ].sort((a, b) => a.n - b.n);

  return (
    <div className="grid gap-10">
      <header className="grid gap-4">
        <div className="grid gap-2">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Series</p>
          <h1 className="font-serif text-5xl tracking-tight text-balance">{series.name}</h1>
          <p className="text-sm text-ink-muted">
            {series.volumes.length} {series.volumes.length === 1 ? "volume" : "volumes"} in the shop
            {series.missing.length > 0 &&
              ` · volume${series.missing.length === 1 ? "" : "s"} ${formatVolumeNumbers(series.missing)} not in the shop`}
          </p>
          <SeriesOwnedNote slug={series.slug} />
        </div>
        {series.hasReadingOrder && (
          <nav aria-label="Order" className="flex gap-1 text-sm">
            {(
              [
                ["publication", "Publication order", routes.series(series.slug)],
                ["reading", "Reading order", routes.series(series.slug, "reading")],
              ] as const
            ).map(([key, label, href]) => (
              <Link
                key={key}
                href={href}
                scroll={false}
                aria-current={(reading ? "reading" : "publication") === key ? "page" : undefined}
                className={cn(
                  "rounded-full border border-line-strong px-3 py-1 text-ink hover:bg-surface-sunken",
                  "focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        <BuyAllVolumes slug={series.slug} volumes={series.volumes} />
      </header>

      <section aria-label="Volumes">
        <ol className={GRID}>
          {slots.map((slot, i) =>
            slot.kind === "volume" ? (
              <li key={slot.volume.workId}>
                <Label>
                  {reading ? `${nth(i + 1)} to read · volume ${slot.n}` : `Volume ${slot.n}`}
                </Label>
                <BookCard book={slot.volume.books[0]!}>
                  <OwnedMark slug={series.slug} workId={slot.volume.workId} positions={[slot.n]} />
                  <OtherEditions books={slot.volume.books} />
                </BookCard>
              </li>
            ) : (
              <li key={`missing-${slot.n}`}>
                <Label>Volume {slot.n}</Label>
                <div className="grid aspect-[2/3] place-content-center gap-2 rounded-md border border-dashed border-line-strong p-4 text-center">
                  <p className="text-sm text-ink-muted">Not in the shop</p>
                  <Link
                    href={routes.accountSpecialOrders({
                      title: `${series.name}, volume ${slot.n}`,
                    })}
                    className="text-sm text-accent underline-offset-4 hover:underline"
                  >
                    Ask us to order it
                  </Link>
                </div>
              </li>
            ),
          )}
        </ol>
        {reading && series.missing.length > 0 && (
          <p className="mt-6 text-sm text-ink-muted">
            Not in the shop: volume{series.missing.length === 1 ? "" : "s"}{" "}
            {formatVolumeNumbers(series.missing)} (by publication).{" "}
            <Link href={routes.series(series.slug)} className="text-accent hover:underline">
              See where they fit
            </Link>
          </p>
        )}
      </section>

      {series.boxSets.length > 0 && (
        <section aria-labelledby="box-sets" className="grid gap-4">
          <h2 id="box-sets" className="font-serif text-2xl tracking-tight">
            Box sets
          </h2>
          <ul className={GRID}>
            {series.boxSets.map((box) => (
              <li key={box.workId}>
                <Label>Volumes {formatVolumeNumbers(box.covers)}</Label>
                <BookCard book={box.books[0]!}>
                  <OwnedMark slug={series.slug} workId={box.workId} positions={box.covers} />
                  <OtherEditions books={box.books} />
                </BookCard>
              </li>
            ))}
          </ul>
        </section>
      )}

      {series.companions.length > 0 && (
        <section aria-labelledby="companions" className="grid gap-4">
          <h2 id="companions" className="font-serif text-2xl tracking-tight">
            Companion books
          </h2>
          <ul className={GRID}>
            {series.companions.map((c) => (
              <li key={c.workId}>
                <BookCard book={c.books[0]!}>
                  <OwnedMark slug={series.slug} workId={c.workId} positions={[]} />
                  <OtherEditions books={c.books} />
                </BookCard>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
