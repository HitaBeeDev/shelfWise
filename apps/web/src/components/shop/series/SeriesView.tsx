import type { ProductSummary, SeriesDetail } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { BookCard } from "@/components/shop/BookCard";
import { Reveal } from "@/components/ui/Reveal";
import { Link } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { getT, richText, type TFunction } from "@/i18n/messages";
import { bookGrid } from "@/lib/book-grid";
import { routes } from "@/lib/routes";
import { formatVolumeNumbers, ordinal as nth, volumesInOrder } from "@/lib/series";
import { cn } from "@/lib/utils";

import { BuyAllVolumes } from "./BuyAllVolumes";
import { OwnedMark, SeriesOwnedNote } from "./SeriesOwned";

const GRID = bookGrid({ roomy: true });
/** "Also: Hardcover, English" links to a work's other editions under its card. */
function OtherEditions({ books, t }: { books: ProductSummary[]; t: TFunction }) {
  if (books.length < 2) return null;
  return (
    <p className="relative z-10 text-xs text-ink-muted">
      {t("seriesPage.also")}{" "}
      {books.slice(1).map((b, i) => (
        <span key={b.id}>
          {i > 0 && ", "}
          <Link
            href={routes.book(b.slug)}
            className="underline decoration-line-strong underline-offset-2 hover:text-ink"
          >
            {t(`format.${b.format}.label`)} {t(`filter.lang.${b.language}`)}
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
  lang,
  series,
  order,
}: {
  lang: Locale;
  series: SeriesDetail;
  order: "publication" | "reading";
}) {
  const t = getT(lang);
  const numbers = (positions: readonly number[]) => formatVolumeNumbers(positions, lang);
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
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
            {t("seriesPage.eyebrow")}
          </p>
          <h1 className="font-serif text-5xl tracking-tight text-balance">{series.name}</h1>
          <p className="text-sm text-ink-muted">
            {t(series.volumes.length === 1 ? "seriesPage.inShop.one" : "seriesPage.inShop.other", {
              count: series.volumes.length,
            })}
            {series.missing.length > 0 &&
              t(
                series.missing.length === 1 ? "seriesPage.missing.one" : "seriesPage.missing.other",
                { numbers: numbers(series.missing) },
              )}
          </p>
          <SeriesOwnedNote
            slug={series.slug}
            missing={series.missing}
            volumes={series.volumes.map((v) => ({
              position: v.position,
              title: v.title,
              slug: v.books[0]?.slug ?? null,
            }))}
          />
        </div>
        {series.hasReadingOrder && (
          <nav aria-label={t("seriesPage.order")} className="flex gap-1 text-sm">
            {(
              [
                ["publication", t("seriesPage.publication"), routes.series(series.slug)],
                ["reading", t("seriesPage.reading"), routes.series(series.slug, "reading")],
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

      <Reveal>
        <section aria-label={t("seriesPage.volumes")}>
          <ol className={GRID}>
            {slots.map((slot, i) =>
              slot.kind === "volume" ? (
                <li key={slot.volume.workId}>
                  <Label>
                    {reading
                      ? t("seriesPage.nthToRead", { nth: nth(i + 1, lang), n: slot.n })
                      : t("seriesPage.volume", { n: slot.n })}
                  </Label>
                  <BookCard book={slot.volume.books[0]!}>
                    <OwnedMark
                      slug={series.slug}
                      workId={slot.volume.workId}
                      positions={[slot.n]}
                    />
                    <OtherEditions books={slot.volume.books} t={t} />
                  </BookCard>
                </li>
              ) : (
                <li key={`missing-${slot.n}`}>
                  <Label>{t("seriesPage.volume", { n: slot.n })}</Label>
                  <div className="grid aspect-[2/3] place-content-center gap-2 rounded-md border border-dashed border-line-strong p-4 text-center">
                    <p className="text-sm text-ink-muted">{t("seriesPage.notInShop")}</p>
                    <Link
                      href={routes.accountSpecialOrders({
                        title: t("seriesPage.orderTitle", { name: series.name, n: slot.n }),
                      })}
                      className="text-sm text-accent underline-offset-4 hover:underline"
                    >
                      {t("seriesPage.askOrder")}
                    </Link>
                  </div>
                </li>
              ),
            )}
          </ol>
          {reading && series.missing.length > 0 && (
            <p className="mt-6 text-sm text-ink-muted">
              {richText(
                t(
                  series.missing.length === 1
                    ? "seriesPage.missingReading.one"
                    : "seriesPage.missingReading.other",
                  { numbers: numbers(series.missing) },
                ),
                {
                  link: (
                    <Link
                      href={routes.series(series.slug)}
                      className="text-accent hover:underline"
                    />
                  ),
                },
              )}
            </p>
          )}
        </section>
      </Reveal>

      {series.boxSets.length > 0 && (
        <section aria-labelledby="box-sets" className="grid gap-4">
          <h2 id="box-sets" className="font-serif text-2xl tracking-tight">
            {t("seriesPage.boxSets")}
          </h2>
          <ul className={GRID}>
            {series.boxSets.map((box) => (
              <li key={box.workId}>
                <Label>{t("seriesPage.volumesN", { numbers: numbers(box.covers) })}</Label>
                <BookCard book={box.books[0]!}>
                  <OwnedMark slug={series.slug} workId={box.workId} positions={box.covers} />
                  <OtherEditions books={box.books} t={t} />
                </BookCard>
              </li>
            ))}
          </ul>
        </section>
      )}

      {series.companions.length > 0 && (
        <section aria-labelledby="companions" className="grid gap-4">
          <h2 id="companions" className="font-serif text-2xl tracking-tight">
            {t("seriesPage.companions")}
          </h2>
          <ul className={GRID}>
            {series.companions.map((c) => (
              <li key={c.workId}>
                <BookCard book={c.books[0]!}>
                  <OwnedMark slug={series.slug} workId={c.workId} positions={[]} />
                  <OtherEditions books={c.books} t={t} />
                </BookCard>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
