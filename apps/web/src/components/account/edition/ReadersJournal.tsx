"use client";

import type { OrderSummary } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate";
import { Arrow } from "@/components/shop/home/Arrow";
import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { Link, useFormat, useLang, useLocalizeMessage, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { ORDER_STATUS_TONE } from "@/lib/order-status";
import { cartKeys, orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { currentShipment, type JournalEvent, journalEvents, pad2 } from "./edition-data";
import { SectionLabel } from "./EditionParts";
import type { useEditionData } from "./use-edition-data";

type EditionData = ReturnType<typeof useEditionData>;

const KIND_LABEL: Record<JournalEvent["kind"], MessageKey> = {
  saved: "edition.journal.saved",
  shelved: "edition.journal.shelved",
  followed: "edition.journal.followed",
  ordered: "edition.journal.ordered",
  giftCard: "edition.journal.giftCard",
};

/**
 * ★ Your story so far: the account's real activity as a chronological index on
 * paper. Saved books, books put on the bookshelf, authors followed, demo orders and gift
 * cards added, each with the date it happened and a way to it; the newest order leads
 * with its parcel. Nothing is inferred: no reading streaks, no "books finished".
 *
 * A new account gets no journal to pretend with: "Your story is just beginning." and
 * three real first steps, set beneath the line so it reads on one or two lines.
 */
export function ReadersJournal({ data, n }: { data: EditionData; n: number }) {
  const t = useT();
  const sources = [data.wishlist.query, data.shelf.query, data.following, data.orders, data.wallet];
  const pending = sources.some((q) => q.isPending);
  const failed = sources.filter((q) => q.isError).length;
  const latest = data.orders.data?.items[0];
  const events = journalEvents({
    lists: data.wishlist.lists,
    entries: data.shelf.query.data?.entries,
    following: data.following.data?.items,
    orders: data.orders.data?.items,
    cards: data.wallet.data?.cards,
  }).filter((e) => !(latest && e.id === `ordered-${latest.number}`));
  const empty = !pending && events.length === 0 && !latest;

  return (
    <section
      aria-labelledby="ed-journal-title"
      className="@container grid content-start gap-5 border-t-2 border-ink pt-5"
    >
      <SectionLabel n={n}>{t("edition.journal.label")}</SectionLabel>

      <div
        className={cn(
          "grid gap-x-10 gap-y-4",
          !empty && "gap-y-6 @3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]",
        )}
      >
        <h2
          id="ed-journal-title"
          className="text-[clamp(2rem,1.5rem+1.5vw,2.75rem)] leading-[0.9] tracking-[-0.04em]"
        >
          {empty ? (
            <em className="block font-editorial text-[clamp(1.875rem,1.5rem+1.1vw,2.5rem)] font-normal tracking-[-0.01em] text-balance italic">
              {t("edition.journal.beginning")}
              <span className="text-vermilion">.</span>
            </em>
          ) : (
            <>
              <span className="block font-black uppercase">{t("edition.journal.line1")}</span>
              <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
                {t("edition.journal.line2")}
                <span className="text-vermilion">.</span>
              </em>
            </>
          )}
        </h2>

        {pending ? (
          <ul aria-hidden className="grid">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex gap-4 border-b border-line py-3">
                <span className="h-4 w-12 bg-surface-sunken" />
                <span className="h-4 flex-1 bg-surface-sunken" />
              </li>
            ))}
          </ul>
        ) : failed === sources.length ? (
          <div className="grid content-start gap-3">
            <p className="text-ink-muted">{t("edition.loadError")}</p>
            <button
              type="button"
              onClick={() => sources.forEach((q) => void q.refetch())}
              className="justify-self-start border-b-2 border-current pb-0.5 text-sm font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              {t("edition.retry")}
            </button>
          </div>
        ) : empty ? (
          <FirstSteps />
        ) : (
          <div className="grid content-start gap-4">
            {latest && <LatestOrder order={latest} />}
            <ol className="grid">
              {events.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </ol>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              {failed > 0 ? (
                <p className="text-ink-muted">{t("edition.journal.partial")}</p>
              ) : (
                <span />
              )}
              <QuietLink href={routes.accountOrders()}>{t("edition.journal.allOrders")}</QuietLink>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function EventRow({ event }: { event: JournalEvent }) {
  const t = useT();
  const format = useFormat();
  const thisYear = new Date().getFullYear() === new Date(event.at).getFullYear();
  const { href, main, extra } = describe(event, t);
  return (
    <li className="group/row border-b border-line first:border-t">
      <Link
        href={href}
        className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-baseline gap-x-4 py-3 transition-colors duration-(--motion-fast) ease-page hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring @lg:grid-cols-[5.5rem_7rem_minmax(0,1fr)_auto]"
      >
        <time dateTime={event.at} className="text-xs text-ink-muted tabular-nums">
          {thisYear ? format.dayMonth(event.at) : format.shortDate(event.at)}
        </time>
        <span className="hidden text-xs font-semibold text-ink-muted uppercase @lg:block">
          {t(KIND_LABEL[event.kind])}
        </span>
        <span className="min-w-0">
          <span className="text-xs font-semibold text-ink-muted uppercase @lg:hidden">
            {t(KIND_LABEL[event.kind])} ·{" "}
          </span>
          {main}
          {extra && <span className="line-clamp-1 text-sm text-ink-muted">{extra}</span>}
        </span>
        <Arrow className="size-3.5 text-ink-muted transition-[translate,color] duration-(--motion-fast) ease-page group-hover/row:translate-x-(--hover-nudge) group-hover/row:text-ink" />
      </Link>
    </li>
  );
}

function describe(
  event: JournalEvent,
  t: ReturnType<typeof useT>,
): { href: string; main: ReactNode; extra?: string } {
  const title = (s: string) => <em className="font-editorial text-lg leading-tight italic">{s}</em>;
  switch (event.kind) {
    case "saved":
      return {
        href: routes.book(event.book.slug),
        main: title(event.book.title),
        extra: event.book.authorNames,
      };
    case "shelved":
      return {
        href: event.slug ? routes.book(event.slug) : routes.accountBookshelf(),
        main: title(event.title),
      };
    case "followed":
      return { href: routes.author(event.slug), main: title(event.name) };
    case "ordered":
      return {
        href: routes.accountOrder(event.order.number),
        main: <span className="font-mono text-sm">{event.order.number}</span>,
        extra: [
          t(event.order.itemCount === 1 ? "orderList.books.one" : "orderList.books.other", {
            count: event.order.itemCount,
          }),
          t(`orderStatus.${event.order.status}`),
        ].join(" · "),
      };
    case "giftCard":
      return {
        href: routes.accountGiftCards(),
        main: (
          <span className="text-sm">{t("edition.journal.cardEnding", { last4: event.last4 })}</span>
        ),
      };
  }
}

/** The newest order, first: its state, its parcel and the shop's "Buy again". */
function LatestOrder({ order }: { order: OrderSummary }) {
  const t = useT();
  const lang = useLang();
  const format = useFormat();
  const localize = useLocalizeMessage();
  const toast = useToast();
  const queryClient = useQueryClient();
  // The order page's own query, so opening it from here is instant.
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
    <div className="grid gap-3 bg-surface-sunken p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="grid gap-1">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xs font-semibold uppercase">
            {t("edition.journal.latestOrder")}
          </span>
          <Badge variant={ORDER_STATUS_TONE[order.status]}>
            {t(`orderStatus.${order.status}`)}
          </Badge>
        </p>
        <p className="text-sm text-ink-muted">
          <Link
            href={routes.accountOrder(order.number)}
            className="font-mono text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {order.number}
          </Link>{" "}
          · {format.date(order.createdAt)} · {formatCents(order.totalCents)}
        </p>
        {shipment && (
          <p className="text-sm">
            {t(`tracking.${shipment.status}`)}
            {shipment.status !== "DELIVERED" &&
              ` · ${t("overview.expected", {
                range: formatDayRange(
                  shipment.estimatedDelivery.earliest,
                  shipment.estimatedDelivery.latest,
                  lang,
                ),
              })}`}{" "}
            ·{" "}
            <Link
              href={routes.tracking(shipment.trackingNumber)}
              className="underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t("edition.journal.track")}
            </Link>
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={buyAgain.isPending}
        onClick={() => buyAgain.mutate()}
        className="justify-self-start border-2 border-ink px-3 py-2 text-xs font-bold uppercase transition-colors duration-(--motion-fast) ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
      >
        {t("orderActions.buyAgain")}
      </button>
    </div>
  );
}

/** A new account's first steps: real places to go, numbered like the shop's index. */
function FirstSteps() {
  const t = useT();
  const steps = [
    { href: routes.books(), label: "edition.journal.step1", note: "edition.journal.step1Note" },
    {
      href: routes.accountBookshelf(),
      label: "edition.journal.step2",
      note: "edition.journal.step2Note",
    },
    {
      href: routes.accountGiftCards(),
      label: "edition.journal.step3",
      note: "edition.journal.step3Note",
    },
  ] as const;
  return (
    <ol className="grid @xl:grid-cols-3 @xl:gap-6">
      {steps.map((step, i) => (
        <li key={step.href} className="border-b border-line @xl:border-t @xl:border-b-0">
          <Link
            href={step.href}
            className="group/step grid gap-1 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            <span className="text-xs font-medium text-vermilion-deep tabular-nums">
              {pad2(i + 1)}
            </span>
            <span className="flex items-center gap-2 font-medium">
              {t(step.label)}
              <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/step:translate-x-(--hover-nudge)" />
            </span>
            <span className="text-sm text-ink-muted">{t(step.note)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function QuietLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group/q inline-flex items-center gap-1.5 text-xs font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      {children}
      <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/q:translate-x-(--hover-nudge)" />
    </Link>
  );
}
