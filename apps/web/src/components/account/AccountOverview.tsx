"use client";

import type { OrderSummary, ProductSummary, Shipment, WishlistList } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { formatDayRange } from "@/components/shop/book/DeliveryEstimate";
import { BookCover } from "@/components/shop/BookCover";
import { reasonLabel } from "@/components/shop/personal/personal-labels";
import { formatCents } from "@/components/shop/PriceTag";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { Link, useFormat, useLang, useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { ORDER_STATUS_TONE } from "@/lib/order-status";
import { cartKeys, orderKeys, paymentKeys, personalKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

/** Books per card: a glance, not a list (each card links to the full page). */
const CARD_BOOKS = 3;

/**
 * The wishlist books that can be ordered now, newest first, each edition once (a book can
 * sit on several lists). Exported for tests.
 */
export function orderableWishlistBooks(lists: WishlistList[], max = CARD_BOOKS): ProductSummary[] {
  const seen = new Set<string>();
  return lists
    .flatMap((list) => list.items)
    .toSorted((a, b) => b.addedAt.localeCompare(a.addedAt))
    .map((item) => item.book)
    .filter((book) => book.stock > 0 && !seen.has(book.id) && seen.add(book.id))
    .slice(0, max);
}

/** The parcel to show: the one still on its way, else the latest. Exported for tests. */
export function currentShipment(shipments: Shipment[]): Shipment | undefined {
  const latest = shipments.toSorted((a, b) => b.shippedAt.localeCompare(a.shippedAt));
  return latest.find((s) => s.status !== "DELIVERED") ?? latest[0];
}

/**
 * ★ Account → Overview (CHECKLIST §4.8), where sign-in lands: the latest order and its
 * parcel, "Buy again", wishlist books ready to order, the next books in series the reader
 * buys, and the gift card balance. Each card reads the same query as its own page, so
 * opening that page shows the data at once.
 */
export function AccountOverview() {
  const { user } = useUser();
  const t = useT();
  return (
    <div className="grid content-start gap-6">
      <header className="grid gap-1">
        <h1 className="font-serif text-4xl tracking-tight">
          {user?.name ? t("overview.hello", { name: user.name }) : t("accountPage.overview")}
        </h1>
        <p className="text-ink-muted">{t("overview.intro")}</p>
      </header>
      <LatestOrder />
      <div className="grid gap-6 md:grid-cols-2">
        <WishlistInStock />
        <NextInSeries />
        <GiftCardBalance />
      </div>
    </div>
  );
}

function OverviewCard({
  title,
  link,
  children,
  className,
}: {
  title: string;
  link?: { href: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  const id = `overview-${title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <section
      aria-labelledby={id}
      className={`grid content-start gap-4 rounded-md border border-line bg-surface p-5 ${className ?? ""}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={id} className="font-serif text-xl">
          {title}
        </h2>
        {link && (
          <Link
            href={link.href}
            className="text-sm text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/* ── Latest order, its parcel, buy again ─────────────────────────────────── */

function LatestOrder() {
  const t = useT();
  const latest = useQuery({
    // The orders page's first page with the same size would be another entry: this one
    // asks for one order only.
    queryKey: [...orderKeys.list(), "latest"],
    queryFn: ({ signal }) => endpoint("orders.list", { query: { page: 1, limit: 1 }, signal }),
  });
  const order = latest.data?.items[0];

  return (
    <OverviewCard
      title={t("overview.latestOrder")}
      link={order ? { href: routes.accountOrders(), label: t("overview.allOrders") } : undefined}
    >
      {latest.isPending ? (
        <Skeleton className="h-20 w-full" />
      ) : latest.isError ? (
        <p className="text-sm text-ink-muted">{t("overview.loadError")}</p>
      ) : order ? (
        <OrderGlance order={order} />
      ) : (
        <Empty
          text={t("overview.noOrders")}
          link={{ href: routes.books(), label: t("overview.browse") }}
        />
      )}
    </OverviewCard>
  );
}

function OrderGlance({ order }: { order: OrderSummary }) {
  const t = useT();
  const lang = useLang();
  const format = useFormat();
  const localize = useLocalizeMessage();
  const toast = useToast();
  const queryClient = useQueryClient();
  // The full order, for its parcels: the order page's own query, so it opens instantly.
  const detail = useQuery({
    queryKey: orderKeys.detail(order.number),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number: order.number }, signal }),
  });
  const shipment = detail.data && currentShipment(detail.data.shipments);

  const buyAgain = useMutation({
    mutationFn: () => endpoint("orders.buyAgain", { params: { number: order.number } }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
      toast({
        title: t(result.added.length > 0 ? "orderActions.added" : "orderActions.nothingAdded"),
        description: [
          result.added.map((a) => `${a.quantity} × ${a.title}`).join(", "),
          result.skipped.map((s) => `${s.title}: ${localize(s.reason)}`).join(" "),
        ]
          .filter(Boolean)
          .join(" · "),
      });
    },
    onError: (error) =>
      toast({
        title: t("orderActions.addFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      }),
  });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <Link
            href={routes.accountOrder(order.number)}
            className="font-mono text-sm text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {order.number}
          </Link>
          <span className="text-xs text-ink-muted">
            {format.date(order.createdAt)} ·{" "}
            {t(order.itemCount === 1 ? "orderList.books.one" : "orderList.books.other", {
              count: order.itemCount,
            })}{" "}
            · {formatCents(order.totalCents)}
          </span>
        </div>
        <Badge variant={ORDER_STATUS_TONE[order.status]}>{t(`orderStatus.${order.status}`)}</Badge>
      </div>

      {shipment && (
        <div className="grid gap-1 rounded-sm bg-surface-sunken p-3 text-sm">
          <p className="font-medium text-ink">{t(`tracking.${shipment.status}`)}</p>
          {shipment.status !== "DELIVERED" && (
            <p className="text-ink-muted">
              {t("overview.expected", {
                range: formatDayRange(
                  shipment.estimatedDelivery.earliest,
                  shipment.estimatedDelivery.latest,
                  lang,
                ),
              })}
            </p>
          )}
          <Link
            href={routes.tracking(shipment.trackingNumber)}
            className="justify-self-start text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("overview.track", { number: shipment.trackingNumber })}
          </Link>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Link
          href={routes.accountOrder(order.number)}
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          {t("overview.viewOrder")}
        </Link>
        <Button
          variant="secondary"
          size="sm"
          loading={buyAgain.isPending}
          onClick={() => buyAgain.mutate()}
        >
          {t("orderActions.buyAgain")}
        </Button>
      </div>
    </div>
  );
}

/* ── Wishlist, next in series, gift cards ────────────────────────────────── */

function WishlistInStock() {
  const t = useT();
  const { query } = useWishlist();
  const lists = query.data?.lists ?? [];
  const saved = lists.some((l) => l.items.length > 0);
  const books = orderableWishlistBooks(lists);

  return (
    <OverviewCard
      title={t("overview.wishlist")}
      link={{ href: routes.accountWishlist(), label: t("overview.openWishlist") }}
    >
      {query.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : books.length > 0 ? (
        <BookRows books={books.map((book) => ({ book, note: formatCents(book.priceCents) }))} />
      ) : (
        <p className="text-sm text-ink-muted">
          {t(saved ? "overview.wishlistNoneInStock" : "overview.wishlistEmpty")}
        </p>
      )}
    </OverviewCard>
  );
}

function NextInSeries() {
  const { user } = useUser();
  const t = useT();
  const lang = useLang();
  // Only with consent to personalised suggestions; without it the shelf isn't there.
  const shelves = useQuery({
    queryKey: personalKeys.shelves(user?.id ?? null, ["overview"]),
    queryFn: ({ signal }) => endpoint("personal.shelves", { query: {}, signal }),
    enabled: Boolean(user),
  });
  const next = shelves.data?.shelves.find((s) => s.kind === "NEXT_IN_SERIES")?.books ?? [];

  if (shelves.isPending) return <Skeleton className="h-48 w-full rounded-md" />;
  if (next.length === 0) return null;
  return (
    <OverviewCard title={t("overview.nextInSeries")}>
      <BookRows
        books={next.slice(0, CARD_BOOKS).map(({ book, reason }) => ({
          book,
          note: reasonLabel(reason, lang) ?? formatCents(book.priceCents),
        }))}
      />
    </OverviewCard>
  );
}

function GiftCardBalance() {
  const { user } = useUser();
  const t = useT();
  const wallet = useQuery({
    queryKey: paymentKeys.wallet(user?.id ?? ""),
    queryFn: ({ signal }) => endpoint("giftCards.wallet", { signal }),
    enabled: Boolean(user),
  });
  const active = wallet.data?.cards.filter((c) => c.status === "ACTIVE" && c.balanceCents > 0);

  return (
    <OverviewCard
      title={t("overview.giftCards")}
      link={{ href: routes.accountGiftCards(), label: t("overview.manageGiftCards") }}
    >
      {wallet.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : wallet.data && wallet.data.storeCreditCents > 0 ? (
        <div className="grid gap-1">
          <p className="font-serif text-3xl font-semibold tabular-nums">
            {formatCents(wallet.data.storeCreditCents)}
          </p>
          <p className="text-sm text-ink-muted">
            {t(active?.length === 1 ? "overview.creditCards.one" : "overview.creditCards.other", {
              count: active?.length ?? 0,
            })}
          </p>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">{t("overview.noCredit")}</p>
      )}
    </OverviewCard>
  );
}

/* ── Shared bits ─────────────────────────────────────────────────────────── */

function BookRows({ books }: { books: { book: ProductSummary; note: string }[] }) {
  return (
    <ul className="grid gap-3">
      {books.map(({ book, note }) => (
        <li key={book.id} className="grid grid-cols-[2.5rem_1fr] items-center gap-3">
          <Link href={routes.book(book.slug)} tabIndex={-1} aria-hidden>
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genre.slug}
              sizes="40px"
              coverSize="M"
            />
          </Link>
          <div className="grid min-w-0 gap-0.5 text-sm">
            <Link
              href={routes.book(book.slug)}
              className="truncate font-medium text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {book.title}
            </Link>
            <span className="truncate text-xs text-ink-muted">
              {book.authorNames} · {note}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Empty({ text, link }: { text: string; link: { href: string; label: string } }) {
  return (
    <p className="text-sm text-ink-muted">
      {text}{" "}
      <Link href={link.href} className="text-accent underline-offset-4 hover:underline">
        {link.label}
      </Link>
    </p>
  );
}
