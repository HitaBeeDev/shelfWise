"use client";

import {
  amountDue,
  DELIVERY_POINT_LABEL,
  hasInvoice,
  orderChangeWindow,
  SHIPPING_COUNTRIES,
} from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { AddressBlock } from "@/components/shop/AddressBlock";
import { BookCover } from "@/components/shop/BookCover";
import { GiftNote } from "@/components/shop/gift/GiftNote";
import { formatCents } from "@/components/shop/PriceTag";
import { VatLine } from "@/components/shop/VatLine";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { formatDate, ORDER_STATUS_LABEL, ORDER_STATUS_TONE } from "@/lib/order-status";
import { orderKeys } from "@/lib/query-keys";
import { FORMAT_LABEL, routes } from "@/lib/routes";

import { InvoiceButton } from "./InvoiceButton";
import { CancelLineButton, OrderActions } from "./OrderActions";
import { OrderReturns } from "./OrderReturns";
import { OrderTimeline } from "./OrderTimeline";
import { Shipments } from "./Shipments";

const METHOD = { STANDARD: "Standard shipping", EXPRESS: "Express shipping" } as const;

/** One of the user's orders. Someone else's number is "not found", like a wrong one. */
export function OrderDetail({ number }: { number: string }) {
  const query = useQuery({
    queryKey: orderKeys.detail(number),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number }, signal }),
  });

  if (query.isPending) {
    return (
      <SkeletonGroup label="Loading your order…" className="grid gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </SkeletonGroup>
    );
  }
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.statusCode === 404) {
      return (
        <EmptyState
          title="We couldn't find this order"
          description="Check the order number, or find it in your list of orders."
          action={
            <Link href={routes.accountOrders()} className={buttonClasses({ variant: "secondary" })}>
              My orders
            </Link>
          }
        />
      );
    }
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load this order"
        onRetry={() => void query.refetch()}
      />
    );
  }

  const order = query.data;
  const address = order.shippingAddress;
  const country =
    SHIPPING_COUNTRIES.find((c) => c.code === address.country)?.name ?? address.country;

  return (
    <article className="grid gap-8">
      <header className="grid gap-2">
        <Link
          href={routes.accountOrders()}
          className="justify-self-start text-sm text-ink-muted hover:text-ink"
        >
          ← My orders
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl text-ink sm:text-3xl">{order.number}</h1>
          <Badge variant={ORDER_STATUS_TONE[order.status]}>
            {ORDER_STATUS_LABEL[order.status]}
          </Badge>
        </div>
        <p className="text-sm text-ink-muted">Ordered on {formatDate(order.createdAt)}</p>
        {/* ★ CHECKLIST 25.8: pay an unpaid order again; the invoice once it's paid. */}
        <div className="flex flex-wrap items-start gap-3 pt-1">
          {order.status === "PENDING" && (
            <Link href={routes.checkoutPay(order.number)} className={buttonClasses({ size: "sm" })}>
              Complete payment
            </Link>
          )}
          {hasInvoice(order.status) && <InvoiceButton orderNumber={order.number} />}
        </div>
        <OrderActions order={order} />
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
        <div className="grid content-start gap-8">
          <section aria-labelledby="items-heading" className="grid gap-3">
            <h2 id="items-heading" className="font-serif text-xl">
              Books
            </h2>
            <ul className="divide-y divide-line rounded-md border border-line bg-surface">
              {order.items.map((item) => (
                <li key={item.id} className="grid grid-cols-[3rem_1fr_auto] items-center gap-4 p-3">
                  <BookCover
                    title={item.title}
                    authorNames={item.authorNames}
                    coverId={item.coverId}
                    sizes="48px"
                    coverSize="M"
                  />
                  <div className="min-w-0">
                    {item.productSlug ? (
                      <Link
                        href={routes.book(item.productSlug)}
                        className="line-clamp-1 font-serif text-ink hover:underline"
                      >
                        {item.title}
                      </Link>
                    ) : (
                      // The edition was deleted: the snapshot stays, the book page doesn't.
                      <p className="line-clamp-1 font-serif text-ink">{item.title}</p>
                    )}
                    <p className="truncate text-xs text-ink-muted">
                      {item.authorNames} · {FORMAT_LABEL[item.format]} · {item.quantity} ×{" "}
                      {formatCents(item.unitPriceCents)}
                    </p>
                    <GiftNote gift={item.gift} className="mt-1" />
                    {orderChangeWindow(order.status).canCancel && order.items.length > 1 && (
                      <CancelLineButton order={order} itemId={item.id} title={item.title} />
                    )}
                  </div>
                  <span className="text-sm tabular-nums">{formatCents(item.lineTotalCents)}</span>
                </li>
              ))}
            </ul>
            {order.cancelledLines.length > 0 && (
              <ul className="grid gap-1 text-sm text-ink-muted" aria-label="Cancelled books">
                {order.cancelledLines.map((c, i) => (
                  <li key={i}>
                    <span className="line-through">
                      {c.quantity} × {c.title}
                    </span>{" "}
                    cancelled {formatDate(c.at)}
                  </li>
                ))}
              </ul>
            )}
            <dl className="grid gap-2 rounded-md border border-line p-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="tabular-nums">{formatCents(order.totals.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">{METHOD[order.shippingMethod]}</dt>
                <dd className="tabular-nums">
                  {order.totals.shippingCents === 0
                    ? "Free"
                    : formatCents(order.totals.shippingCents)}
                </dd>
              </div>
              {order.totals.shippingDiscountCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-muted">
                    Shipping discount{order.promoCode ? ` (${order.promoCode})` : ""}
                  </dt>
                  <dd className="tabular-nums">
                    −{formatCents(order.totals.shippingDiscountCents)}
                  </dd>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-line pt-2">
                <dt className="font-medium">Total</dt>
                <dd className="font-serif text-xl font-semibold tabular-nums">
                  {formatCents(order.totals.totalCents)}
                </dd>
              </div>
              <VatLine vatCents={order.totals.vatCents} />
              {order.totals.giftCardCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Paid with gift cards</dt>
                  <dd className="tabular-nums">{formatCents(order.totals.giftCardCents)}</dd>
                </div>
              )}
              {order.payment && amountDue(order.totals) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Paid with {order.payment.label}</dt>
                  <dd className="tabular-nums">{formatCents(amountDue(order.totals))}</dd>
                </div>
              )}
            </dl>
          </section>

          <Shipments shipments={order.shipments} />
          <OrderReturns orderNumber={order.number} />

          <section aria-labelledby="address-heading" className="grid gap-2">
            <h2 id="address-heading" className="font-serif text-xl">
              {order.deliveryPoint
                ? `Pick up at a DHL ${DELIVERY_POINT_LABEL[order.deliveryPoint.type]}`
                : "Shipping to"}
            </h2>
            <address className="text-sm text-ink not-italic">
              {address.fullName}
              <br />
              {address.line1}
              {address.line2 && (
                <>
                  <br />
                  {address.line2}
                </>
              )}
              <br />
              {address.postalCode} {address.city}
              <br />
              {country}
            </address>
          </section>
          {order.deliveryNote && (
            <section aria-labelledby="note-heading" className="grid gap-2">
              <h2 id="note-heading" className="font-serif text-xl">
                Note for the driver
              </h2>
              <p className="text-sm text-pretty text-ink">{order.deliveryNote}</p>
            </section>
          )}
          {order.billingAddress && (
            <section aria-labelledby="billing-heading" className="grid gap-2">
              <h2 id="billing-heading" className="font-serif text-xl">
                Billing address
              </h2>
              <AddressBlock address={order.billingAddress} className="text-sm text-ink" />
            </section>
          )}
        </div>

        <section
          aria-labelledby="status-heading"
          className="h-fit rounded-md border border-line bg-surface p-5 lg:sticky lg:top-24"
        >
          <h2 id="status-heading" className="mb-4 font-serif text-xl">
            Status
          </h2>
          <OrderTimeline order={order} />
        </section>
      </div>
    </article>
  );
}
