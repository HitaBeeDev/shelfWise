"use client";

import {
  hasInvoice,
  type Order,
  orderChangeWindow,
  type OrderListResponse,
  orderStatusSchema,
  type OrderSummary,
} from "@shelfwise/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";

import { InvoiceButton } from "@/components/account/InvoiceButton";
import { BookCover } from "@/components/shop/BookCover";
import { Arrow } from "@/components/shop/home/Arrow";
import { formatCents } from "@/components/shop/PriceTag";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useFormat, useLang, useLocalizedRouter, useT } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/config";
import { endpoint } from "@/lib/api";
import { hasOrderFilters, type OrderFilters, orderListHref } from "@/lib/order-filters";
import { orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";
import { cn } from "@/lib/utils";

import {
  groupByMonth,
  rangeLabel,
  SIMULATED_FULFILMENT,
  STATUS_TONE,
  type StatusTone,
} from "./archive";

export const PAGE_SIZE = 10;
const STATUSES = orderStatusSchema.options;

/** The account's first page with no filters: also how many orders there are in all. */
export function useAllOrders() {
  return useQuery({
    queryKey: [...orderKeys.list(), 1, {}],
    queryFn: ({ signal }) =>
      endpoint("orders.list", { query: { page: 1, limit: PAGE_SIZE }, signal }),
  });
}

/**
 * ★ Account → My orders, "Your orders." (CHECKLIST 25.9): a quiet, exact archive.
 *
 * Five states that never look alike: loading (rows' shapes), no orders at all (a compact
 * neutral panel, no filters, since there is nothing to filter), nothing matching the
 * filters (the toolbar stays, with the way back), an error with "Try again", and the
 * orders. Search (book title or order number, debounced), status and the date range live
 * in the URL, as before; obsolete answers are dropped by the query cache, the previous
 * rows dim while the next ones come, and the new set fades in.
 *
 * Orders are grouped by month, one row each on a thin rule: small real covers, the
 * order number, date and number of books, the status (a small mark and its words), the
 * total, and a disclosure that opens the order in place (see OrderRow).
 */
export function OrderArchive({ page, filters }: { page: number; filters: OrderFilters }) {
  const t = useT();
  const all = useAllOrders();
  const filtered = hasOrderFilters(filters) || page > 1;
  const query = useQuery({
    queryKey: [...orderKeys.list(), page, filters],
    queryFn: ({ signal }) =>
      endpoint("orders.list", { query: { page, limit: PAGE_SIZE, ...filters }, signal }),
    placeholderData: keepPreviousData,
    enabled: filtered,
  });
  const result = filtered ? query : all;

  if (all.isPending || (filtered && query.isPending)) return <ArchiveSkeleton />;
  if (all.isError || result.isError) {
    return (
      <div className="pt-6">
        <ErrorState
          error={all.error ?? result.error}
          title={t("orderList.error")}
          onRetry={() => {
            void all.refetch();
            if (filtered) void query.refetch();
          }}
        />
      </div>
    );
  }
  if (all.data.pageInfo.totalItems === 0) return <NothingOnRecord />;

  return (
    <div className="grid gap-4 pt-4 lg:pt-5">
      <Toolbar filters={filters} total={all.data.pageInfo.totalItems} />
      {result.data ? (
        <Results data={result.data} filters={filters} dim={filtered && query.isPlaceholderData} />
      ) : null}
    </div>
  );
}

function Results({
  data,
  filters,
  dim,
}: {
  data: OrderListResponse;
  filters: OrderFilters;
  dim: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const { items, pageInfo } = data;
  const monthName = (month: string) =>
    new Intl.DateTimeFormat(INTL_LOCALE[lang], {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${month}-01T00:00:00Z`));

  if (items.length === 0) {
    return (
      <div data-wl-in="" className="grid justify-items-start gap-3 border-t border-ink py-8">
        <p className="font-editorial text-2xl italic">{t("archive.noMatch")}</p>
        <Link
          href={orderListHref({})}
          scroll={false}
          className="inline-flex h-10 items-center border border-ink px-4 text-xs font-semibold tracking-[0.06em] uppercase transition-colors duration-(--motion-fast) hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {t("orderList.clear")}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div
        // A new set of rows for each answer (filters or page), so it fades in once.
        key={`${JSON.stringify(filters)}:${pageInfo.page}`}
        data-wl-in=""
        aria-busy={dim || undefined}
        className={cn("grid gap-6 transition-opacity duration-150", dim && "opacity-50")}
      >
        {groupByMonth(items).map(({ month, orders }) => (
          <section key={month} aria-labelledby={`month-${month}`} className="grid">
            <h3
              id={`month-${month}`}
              className="border-b border-ink pb-1.5 text-[0.6875rem] font-semibold tracking-[0.1em] uppercase"
            >
              {monthName(month)}
            </h3>
            <ul className="grid">
              {orders.map((order) => (
                <li key={order.id} className="border-b border-line">
                  <OrderRow order={order} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => orderListHref(filters, p)}
        className="justify-self-center"
      />
    </div>
  );
}

/** A status as a small mark and its words: the colour is never the only signal. */
export function StatusMark({ status }: { status: OrderSummary["status"] }) {
  const t = useT();
  const tone = STATUS_TONE[status];
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap text-ink">
      <ToneDot tone={tone} />
      {t(`orderStatus.${status}`)}
      {SIMULATED_FULFILMENT.includes(status) && (
        <span className="text-[0.6875rem] tracking-[0.04em] text-ink-muted uppercase">
          · {t("archive.simulated")}
        </span>
      )}
    </span>
  );
}

const DOT: Record<StatusTone, string> = {
  done: "bg-[#3f7a4f]",
  pending: "bg-[#c08a2a]",
  moving: "bg-ink",
  inactive: "bg-ink/35",
  failed: "bg-[#b8321f]",
};

function ToneDot({ tone }: { tone: StatusTone }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-2 shrink-0",
        tone === "inactive" ? "rounded-full border border-ink/50" : "rounded-full",
        tone !== "inactive" && DOT[tone],
      )}
    />
  );
}

/**
 * ★ One order, and the page's signature interaction: the row is a disclosure button
 * (aria-expanded, aria-controls) that opens the order in place. The panel grows to its
 * natural height (320ms) while its contents fade and rise 6px (220ms); closing fades them
 * (120ms) and folds it (250ms). It is all CSS transitions, so it can be reversed mid-way,
 * and the rows below simply move with it. Reduced motion: it opens and closes at once.
 *
 * The order's books come from its full record (the same cached query as the order page),
 * asked for as the row appears so the covers show and opening is instant.
 */
function OrderRow({ order }: { order: OrderSummary }) {
  const t = useT();
  const format = useFormat();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const detail = useQuery({
    queryKey: orderKeys.detail(order.number),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number: order.number }, signal }),
    staleTime: 60_000,
  });
  const full = detail.data;

  return (
    <div className="group/order">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t("archive.details", { number: order.number })}
        onClick={() => setOpen((o) => !o)}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink sm:grid-cols-[7.5rem_minmax(0,1fr)_11rem_7rem_1.5rem]"
      >
        <Covers order={full} count={order.itemCount} />
        <span className="grid min-w-0 gap-0.5">
          <span className="font-mono text-sm text-ink">{order.number}</span>
          <span className="text-sm text-ink-muted">
            {format.date(order.createdAt)} ·{" "}
            {t(order.itemCount === 1 ? "orderList.books.one" : "orderList.books.other", {
              count: order.itemCount,
            })}
          </span>
        </span>
        <span className="col-start-1 sm:col-start-auto">
          <StatusMark status={order.status} />
        </span>
        <span className="col-start-2 row-start-1 text-right text-base font-medium tabular-nums sm:col-start-auto sm:row-start-auto">
          {formatCents(order.totalCents)}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(
            "hidden size-4 justify-self-end transition-[rotate] duration-200 ease-page motion-reduce:transition-none sm:block",
            open && "rotate-180",
          )}
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>

      <div
        id={panelId}
        role="region"
        aria-label={t("archive.details", { number: order.number })}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows] ease-page motion-reduce:transition-none",
          open ? "grid-rows-[1fr] duration-[320ms]" : "grid-rows-[0fr] duration-[250ms]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "transition-[opacity,translate] ease-page motion-reduce:transition-none",
              open
                ? "translate-y-0 opacity-100 delay-75 duration-[220ms]"
                : "-translate-y-1.5 opacity-0 duration-[120ms]",
            )}
          >
            <OrderPanel
              summary={order}
              order={full}
              failed={detail.isError}
              onRetry={() => void detail.refetch()}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Up to three of the order's covers, whole, and how many more books there are. */
function Covers({ order, count }: { order: Order | undefined; count: number }) {
  const t = useT();
  if (!order) {
    return (
      <span aria-hidden className="hidden gap-1.5 sm:flex">
        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
          <span key={i} className="aspect-[2/3] w-8 bg-ink/8" />
        ))}
      </span>
    );
  }
  const shown = order.items.slice(0, 3);
  const more =
    order.items.reduce((n, i) => n + i.quantity, 0) - shown.reduce((n, i) => n + i.quantity, 0);
  return (
    <span aria-hidden className="hidden items-end gap-1.5 sm:flex">
      {shown.map((item) => (
        <span key={item.id} className="w-8">
          <BookCover
            title={item.title}
            authorNames={item.authorNames}
            coverId={item.coverId}
            sizes="32px"
            coverSize="M"
          />
        </span>
      ))}
      {more > 0 && (
        <span className="pb-0.5 text-xs text-ink-muted tabular-nums">
          {t("archive.more", { count: more })}
        </span>
      )}
    </span>
  );
}

/**
 * Inside an open order: its books (cover, title, author, format, quantity, line price),
 * the totals, and what can be done with it, all from the order itself: the invoice once
 * it's paid, "Complete payment" while unpaid, the return form once shipped, and "Change
 * or cancel" while the shop still allows it (those open on the full order page, where
 * they live). Addresses and payment stay on that page.
 */
function OrderPanel({
  summary,
  order,
  failed,
  onRetry,
}: {
  summary: OrderSummary;
  order: Order | undefined;
  failed: boolean;
  onRetry: () => void;
}) {
  const t = useT();
  if (!order) {
    return failed ? (
      <p className="pb-5 text-sm text-ink-muted">
        {t("archive.detailsFailed")}{" "}
        <button
          type="button"
          onClick={onRetry}
          className="font-medium text-ink underline underline-offset-4"
        >
          {t("edition.retry")}
        </button>
      </p>
    ) : (
      <div className="grid gap-2 pb-5">
        <Skeleton className="h-14 w-full rounded-none" />
        <Skeleton className="h-14 w-full rounded-none" />
      </div>
    );
  }
  const changes = orderChangeWindow(order.status);
  const returnable = order.status === "DELIVERED" || order.status === "SHIPPED";
  const action =
    "inline-flex h-9 items-center gap-2 border border-ink px-3 text-xs font-semibold tracking-[0.06em] uppercase transition-colors duration-(--motion-fast) hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

  return (
    <div className="grid gap-5 bg-ink/[0.035] px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10">
      <ul className="grid content-start divide-y divide-line">
        {order.items.map((item) => (
          <li
            key={item.id}
            className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-4 py-2.5 first:pt-0"
          >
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
                <span className="truncate font-editorial text-lg leading-tight italic">
                  {item.title}
                </span>
              )}
              <span className="truncate text-xs text-ink-muted">
                {item.authorNames} · {t(`format.${item.format}`)}
                {item.quantity > 1 && ` · ${t("archive.qty", { count: item.quantity })}`}
              </span>
            </span>
            <span className="text-sm tabular-nums">{formatCents(item.lineTotalCents)}</span>
          </li>
        ))}
      </ul>

      <div className="grid content-start gap-4">
        <dl className="grid gap-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-muted">{t("common.subtotal")}</dt>
            <dd className="tabular-nums">{formatCents(order.totals.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">{t(`method.${order.shippingMethod}`)}</dt>
            <dd className="tabular-nums">
              {order.totals.shippingCents === 0
                ? t("common.free")
                : formatCents(order.totals.shippingCents)}
            </dd>
          </div>
          {order.totals.shippingDiscountCents > 0 && (
            <div className="flex justify-between">
              <dt className="text-ink-muted">{t("orderDetail.discount")}</dt>
              <dd className="tabular-nums">−{formatCents(order.totals.shippingDiscountCents)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between border-t border-ink/20 pt-1.5">
            <dt className="font-medium">{t("common.total")}</dt>
            <dd className="text-base font-medium tabular-nums">
              {formatCents(order.totals.totalCents)}
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={routes.accountOrder(summary.number)}
            className={cn(action, "bg-ink text-paper hover:bg-ink/85")}
          >
            {t("archive.fullOrder")}
            <Arrow className="size-3" />
          </Link>
          {order.status === "PENDING" && (
            <Link href={routes.checkoutPay(order.number)} className={action}>
              {t("orderDetail.completePayment")}
            </Link>
          )}
          {returnable && (
            <Link href={routes.accountOrderReturn(order.number)} className={action}>
              {t("orderActions.return")}
            </Link>
          )}
          {(changes.canCancel || changes.canChangeAddress) && (
            <Link href={routes.accountOrder(order.number)} className={action}>
              {t("archive.changeOrCancel")}
            </Link>
          )}
        </div>
        {hasInvoice(order.status) && (
          <div className="[&_button]:h-9 [&_button]:rounded-none [&_button]:border [&_button]:border-ink [&_button]:bg-transparent [&_button]:px-3 [&_button]:text-xs [&_button]:font-semibold [&_button]:tracking-[0.06em] [&_button]:text-ink [&_button]:uppercase [&_button]:shadow-none [&_button:hover]:bg-ink [&_button:hover]:text-paper">
            <InvoiceButton orderNumber={order.number} />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The toolbar, unboxed on a rule: search (debounced; the field keeps its text and focus
 * while the URL follows), status, one date-range control, and "Clear filters" when any
 * is set. Every change goes to the URL (page 1), as before.
 */
function Toolbar({ filters, total }: { filters: OrderFilters; total: number }) {
  const router = useLocalizedRouter();
  const t = useT();
  const id = useId();
  const [q, setQ] = useState(filters.q ?? "");
  const debounced = useDebounced(q.trim(), 350);
  const go = (next: OrderFilters) => router.replace(orderListHref(next), { scroll: false });

  useEffect(() => {
    if (debounced !== (filters.q ?? "")) go({ ...filters, q: debounced || undefined });
    // Only the typed text drives this; the other filters come from the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">
          {t("archive.history")}{" "}
          <span className="font-normal text-ink-muted tabular-nums">· {total}</span>
        </h2>
        <p className="text-xs text-ink-muted">{t("archive.demo")}</p>
      </div>
      <form
        role="search"
        aria-label={t("orderList.filter")}
        onSubmit={(e) => {
          e.preventDefault();
          go({ ...filters, q: q.trim() || undefined });
        }}
        className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-ink py-2"
      >
        <label htmlFor={`${id}-q`} className="relative flex min-w-[14rem] flex-1 items-center">
          <span className="sr-only">{t("orderList.search")}</span>
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="pointer-events-none absolute left-0 size-4 text-ink-muted"
          >
            <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M10.5 10.5l3 3" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          <input
            id={`${id}-q`}
            type="search"
            value={q}
            placeholder={t("orderList.searchPlaceholder")}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 w-full bg-transparent pl-6 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-none"
          />
        </label>
        <label htmlFor={`${id}-status`} className="relative flex items-center">
          <span className="sr-only">{t("orderList.status")}</span>
          <select
            id={`${id}-status`}
            value={filters.status ?? ""}
            onChange={(e) =>
              go({ ...filters, status: (e.target.value || undefined) as OrderFilters["status"] })
            }
            className="h-9 appearance-none border border-ink/30 bg-transparent pr-8 pl-3 text-sm text-ink hover:border-ink focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
          >
            <option value="">{t("archive.anyStatus")}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`orderStatus.${s}`)}
              </option>
            ))}
          </select>
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="pointer-events-none absolute right-2.5 size-3.5"
          >
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </label>
        <DateRange
          from={filters.from}
          to={filters.to}
          onChange={(from, to) => go({ ...filters, from, to })}
        />
        {hasOrderFilters(filters) && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              go({});
            }}
            className="h-9 text-sm font-medium text-ink underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {t("orderList.clear")}
          </button>
        )}
      </form>
    </div>
  );
}

/**
 * One date control for both ends: a button naming the range ("Any date", "From 4 Dec",
 * "4 Dec – 7 Dec 2026") that opens a small panel with the two native date fields (their
 * keyboard and pickers for free), "Clear dates" and "Done". A disclosure: Escape and a
 * click outside close it and return focus.
 */
function DateRange({
  from,
  to,
  onChange,
}: {
  from: string | undefined;
  to: string | undefined;
  onChange: (from: string | undefined, to: string | undefined) => void;
}) {
  const t = useT();
  const format = useFormat();
  const id = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const label = rangeLabel(from, to, (d) => format.shortDate(`${d}T12:00:00Z`), {
    any: t("archive.anyDate"),
    from: t("archive.fromWord"),
    until: t("archive.untilWord"),
  });

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const field =
    "h-9 w-full border border-ink/30 bg-transparent px-2 text-sm text-ink hover:border-ink focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-2 border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink",
          from || to ? "border-ink text-ink" : "border-ink/30 text-ink hover:border-ink",
        )}
      >
        <span className="sr-only">{t("archive.dateRange")}: </span>
        {label}
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn("size-3.5 transition-[rotate] duration-200", open && "rotate-180")}
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      {open && (
        <div
          id={`${id}-panel`}
          role="group"
          aria-label={t("archive.dateRange")}
          className="absolute top-full right-0 z-20 mt-1 grid w-64 [animation:wl-in_200ms_cubic-bezier(0.22,1,0.36,1)] gap-3 border border-ink bg-paper p-4 shadow-[0_12px_28px_-16px_rgb(23_23_20/0.45)] motion-reduce:[animation:none] sm:right-auto sm:left-0"
        >
          <label className="grid gap-1 text-xs font-medium" htmlFor={`${id}-from`}>
            {t("orderList.from")}
            <input
              id={`${id}-from`}
              type="date"
              value={from ?? ""}
              max={to}
              onChange={(e) => onChange(e.target.value || undefined, to)}
              className={field}
            />
          </label>
          <label className="grid gap-1 text-xs font-medium" htmlFor={`${id}-to`}>
            {t("orderList.to")}
            <input
              id={`${id}-to`}
              type="date"
              value={to ?? ""}
              min={from}
              onChange={(e) => onChange(from, e.target.value || undefined)}
              className={field}
            />
          </label>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={!from && !to}
              onClick={() => onChange(undefined, undefined)}
              className="text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline disabled:opacity-40"
            >
              {t("archive.clearDates")}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
              className="h-8 bg-ink px-3 text-xs font-semibold tracking-[0.06em] text-paper uppercase"
            >
              {t("archive.apply")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** No orders at all: a compact, neutral panel, type only, and the way to the books. */
function NothingOnRecord() {
  const t = useT();
  return (
    <div data-wl-in="" className="grid gap-3 pt-4 lg:pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink pb-2">
        <h2 className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">
          {t("archive.history")}
        </h2>
      </div>
      <section
        aria-labelledby="archive-empty-title"
        className="grid content-center justify-items-start gap-4 bg-ink/[0.06] p-6 sm:p-8 lg:min-h-[14.5rem] lg:px-10"
      >
        <p className="text-[0.6875rem] font-semibold tracking-[0.1em] text-ink-muted uppercase">
          {t("archive.empty.kicker")}
        </p>
        <h3
          id="archive-empty-title"
          className="text-[clamp(2rem,1.5rem+1.6vw,3rem)] leading-[0.92] tracking-[-0.045em]"
        >
          <span className="font-black uppercase">{t("archive.empty.line1")}</span>{" "}
          <em className="font-editorial text-[1.08em] font-normal tracking-[0] italic">
            {t("archive.empty.line2")}
            <span className="text-vermilion">.</span>
          </em>
        </h3>
        <p className="text-base text-ink-muted">{t("archive.empty.text")}</p>
        <Link
          href={routes.books()}
          className="group/go inline-flex h-11 items-center gap-3 bg-ink px-5 text-xs font-semibold tracking-[0.08em] text-paper uppercase transition-[background-color] duration-(--motion-fast) hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {t("archive.explore")}
          <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/go:translate-x-(--hover-nudge)" />
        </Link>
      </section>
      <p className="text-[0.6875rem] tracking-[0.06em] text-ink-muted uppercase">
        {t("archive.demo")}
      </p>
    </div>
  );
}

function ArchiveSkeleton() {
  return (
    <div aria-hidden className="grid gap-4 pt-4 lg:pt-5">
      <Skeleton className="h-12 w-full rounded-none" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-none" />
      ))}
    </div>
  );
}
