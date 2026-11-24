"use client";

import {
  allowedOrderActions,
  type CancelReason,
  DELIVERY_POINT_LABEL,
  type Order,
  SHIPPING_COUNTRIES,
  type UpdateOrderStatusInput,
  updateOrderStatusInputSchema,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { type FormEvent, type ReactNode, useId, useState } from "react";

import { AddressBlock } from "@/components/shop/AddressBlock";
import { BookCover } from "@/components/shop/BookCover";
import { GiftNote } from "@/components/shop/gift/GiftNote";
import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Drawer } from "@/components/ui/Drawer";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import {
  ADMIN_ORDER_STATUS_LABEL,
  CANCEL_REASON_LABEL,
  formatDateTime,
  ORDER_STATUS_TONE,
} from "@/lib/order-status";
import { adminKeys } from "@/lib/query-keys";
import { FORMAT_LABEL, routes } from "@/lib/routes";

const METHOD = { STANDARD: "Standard shipping", EXPRESS: "Express shipping" } as const;

/** Reasons an admin can pick; PAYMENT_FAILED is set by the payment flow, never by hand. */
const ADMIN_CANCEL_REASONS: CancelReason[] = ["CUSTOMER_REQUEST", "OUT_OF_STOCK", "ADMIN"];

const SUCCESS: Record<UpdateOrderStatusInput["action"], string> = {
  FULFIL: "Marked as fulfilled",
  SHIP: "Marked as shipped",
  DELIVER: "Marked as delivered",
  CANCEL: "Order cancelled",
};

function useUpdateStatus(order: Order) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: UpdateOrderStatusInput) =>
      endpoint("admin.orders.updateStatus", { params: { id: order.id }, body: input }),
    onSuccess: (updated, input) => {
      queryClient.setQueryData(adminKeys.order(updated.id), updated);
      // The row's status, the KPIs and the inventory all move with it.
      void queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast({
        title:
          input.action === "CANCEL" && updated.status === "REFUNDED"
            ? "Order cancelled and refunded"
            : SUCCESS[input.action],
        description: order.number,
        variant: "success",
      });
    },
    onError: (error) => {
      // 409: someone else moved the order first. Show the fresh state.
      if (error instanceof ApiError && error.statusCode === 409) {
        void queryClient.invalidateQueries({ queryKey: adminKeys.order(order.id) });
      }
      toast({
        title: "Couldn't update the order",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      });
    },
  });
}

/** Lines not in a parcel yet (shipments list lines by title and quantity). */
function unshippedLines(order: Order) {
  const sent = new Map<string, number>();
  for (const s of order.shipments) {
    for (const i of s.items) sent.set(i.title, (sent.get(i.title) ?? 0) + i.quantity);
  }
  return order.items.filter((item) => {
    const already = sent.get(item.title) ?? 0;
    sent.set(item.title, Math.max(0, already - item.quantity));
    return already < item.quantity;
  });
}

function ShipForm({ order, onSubmit, pending }: ActionProps) {
  const id = useId();
  const [tracking, setTracking] = useState("");
  const [error, setError] = useState<string | null>(null);
  // ★ Split shipments (CHECKLIST 25.9): untick lines to send them in a later parcel.
  const open = unshippedLines(order);
  const [picked, setPicked] = useState<string[]>(() => open.map((i) => i.id));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (picked.length === 0) {
      setError("Pick at least one line for this parcel.");
      return;
    }
    const parsed = updateOrderStatusInputSchema.safeParse({
      action: "SHIP",
      trackingNumber: tracking,
      ...(picked.length < open.length ? { itemIds: picked } : {}),
    });
    if (!parsed.success) {
      setError("Enter the tracking number (at least 3 characters).");
      return;
    }
    setError(null);
    onSubmit(parsed.data);
  };

  return (
    <form onSubmit={submit} className="grid gap-1.5" aria-label={`Ship ${order.number}`}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        Tracking number
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
        />
        <Button
          type="button"
          variant="ghost"
          className="shrink-0"
          onClick={() => setTracking(`DEMO${Date.now().toString(36).toUpperCase()}`)}
        >
          Demo number
        </Button>
        <Button type="submit" loading={pending} className="shrink-0">
          {picked.length < open.length ? "Ship this parcel" : "Mark as shipped"}
        </Button>
      </div>
      {open.length > 1 && (
        <fieldset className="grid gap-1 pt-1">
          <legend className="text-xs text-ink-muted">In this parcel</legend>
          {open.map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-accent"
                checked={picked.includes(item.id)}
                onChange={(e) =>
                  setPicked(
                    e.target.checked ? [...picked, item.id] : picked.filter((p) => p !== item.id),
                  )
                }
              />
              {item.quantity} × {item.title}
            </label>
          ))}
        </fieldset>
      )}
      {order.shipments.length > 0 && (
        <p className="text-xs text-ink-muted">
          Already shipped: {order.shipments.map((sh) => sh.trackingNumber).join(", ")}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

interface ActionProps {
  order: Order;
  onSubmit: (input: UpdateOrderStatusInput) => void;
  pending: boolean;
}

function CancelDialog({
  order,
  open,
  onClose,
  onSubmit,
  pending,
}: ActionProps & { open: boolean; onClose: () => void }) {
  const id = useId();
  const [reason, setReason] = useState<CancelReason>("CUSTOMER_REQUEST");
  const refund = order.status === "PAID" || order.status === "FULFILLED";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={refund ? "Cancel and refund this order?" : "Cancel this order?"}
      description={
        refund
          ? `${formatCents(order.totals.totalCents)} goes back to the customer's card and the books return to stock.`
          : order.status === "AUTHORIZED"
            ? "The card authorisation is released and the reserved books return to stock."
            : "The customer hasn't paid yet, so nothing is charged."
      }
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Keep order
          </Button>
          <Button
            variant="danger"
            loading={pending}
            onClick={() => onSubmit({ action: "CANCEL", reason })}
          >
            {refund ? "Cancel and refund" : "Cancel order"}
          </Button>
        </div>
      }
    >
      <div className="grid gap-1.5">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          Reason
        </label>
        <Select id={id} value={reason} onChange={(e) => setReason(e.target.value as CancelReason)}>
          {ADMIN_CANCEL_REASONS.map((r) => (
            <option key={r} value={r}>
              {CANCEL_REASON_LABEL[r]}
            </option>
          ))}
        </Select>
      </div>
    </Dialog>
  );
}

function StatusActions({ order }: { order: Order }) {
  const mutation = useUpdateStatus(order);
  const [cancelling, setCancelling] = useState(false);
  const actions = allowedOrderActions(order.status);

  if (actions.length === 0) {
    return <p className="text-sm text-ink-muted">No further actions: this order is closed.</p>;
  }

  const submit = (input: UpdateOrderStatusInput) =>
    mutation.mutate(input, { onSuccess: () => setCancelling(false) });
  const props = { order, onSubmit: submit, pending: mutation.isPending };

  return (
    <div className="grid gap-3">
      {actions.includes("FULFIL") && (
        <Button loading={mutation.isPending} onClick={() => submit({ action: "FULFIL" })}>
          Mark as fulfilled
        </Button>
      )}
      {actions.includes("SHIP") && <ShipForm {...props} />}
      {actions.includes("DELIVER") && (
        <Button loading={mutation.isPending} onClick={() => submit({ action: "DELIVER" })}>
          Mark as delivered
        </Button>
      )}
      {actions.includes("CANCEL") && (
        <>
          <Button
            variant="secondary"
            onClick={() => setCancelling(true)}
            className="text-danger"
            disabled={mutation.isPending}
          >
            {order.status === "PAID" || order.status === "FULFILLED"
              ? "Cancel and refund…"
              : "Cancel order…"}
          </Button>
          <CancelDialog {...props} open={cancelling} onClose={() => setCancelling(false)} />
        </>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  );
}

function OrderBody({ order }: { order: Order }) {
  const address = order.shippingAddress;
  const country =
    SHIPPING_COUNTRIES.find((c) => c.code === address.country)?.name ?? address.country;

  return (
    <div className="grid gap-6 text-sm">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={ORDER_STATUS_TONE[order.status]}>
            {ADMIN_ORDER_STATUS_LABEL[order.status]}
          </Badge>
          {order.cancelReason && (
            <span className="text-ink-muted">{CANCEL_REASON_LABEL[order.cancelReason]}</span>
          )}
        </div>
        <p className="text-ink-muted">Placed {formatDateTime(order.createdAt)}</p>
      </div>

      <section aria-label="Customer" className="grid gap-1">
        <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Customer</h3>
        <a
          href={`mailto:${order.email}`}
          className="text-accent underline-offset-4 hover:underline"
        >
          {order.email}
        </a>
        <address className="not-italic">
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
          {address.postalCode} {address.city}, {country}
        </address>
        {order.deliveryPoint && (
          <p className="text-ink-muted">
            DHL {DELIVERY_POINT_LABEL[order.deliveryPoint.type]} {order.deliveryPoint.number} ·
            Postnummer {order.deliveryPoint.postNumber}
          </p>
        )}
        {order.deliveryNote && (
          <p>
            <span className="text-ink-muted">Note for the driver: </span>
            {order.deliveryNote}
          </p>
        )}
        {order.billingAddress && (
          <div className="grid gap-0.5">
            <p className="text-xs text-ink-muted">Billing address</p>
            <AddressBlock address={order.billingAddress} />
          </div>
        )}
        <p className="text-ink-muted">
          {METHOD[order.shippingMethod]}
          {order.trackingNumber && (
            <>
              {" · "}Tracking <span className="font-mono text-ink">{order.trackingNumber}</span>
            </>
          )}
        </p>
      </section>

      <section aria-label="Books" className="grid gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Books</h3>
        {order.items.some((i) => i.gift) && (
          <p className="rounded-sm bg-warning-soft px-3 py-2 text-xs text-warning">
            Gift order: wrap the marked books and add their cards.
          </p>
        )}
        <ul className="divide-y divide-line rounded-md border border-line">
          {order.items.map((item) => (
            <li key={item.id} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 p-2.5">
              <BookCover
                title={item.title}
                authorNames={item.authorNames}
                coverId={item.coverId}
                sizes="40px"
                coverSize="M"
              />
              <div className="min-w-0">
                {item.productSlug ? (
                  <Link
                    href={routes.book(item.productSlug)}
                    className="line-clamp-1 text-ink hover:underline"
                  >
                    {item.title}
                  </Link>
                ) : (
                  // The edition was deleted: the snapshot stays, the book page doesn't.
                  <p className="line-clamp-1 text-ink">{item.title}</p>
                )}
                <p className="truncate text-xs text-ink-muted">
                  {FORMAT_LABEL[item.format]} · ISBN {item.isbn} · {item.quantity} ×{" "}
                  {formatCents(item.unitPriceCents)}
                </p>
                <GiftNote gift={item.gift} className="mt-1" />
              </div>
              <span className="tabular-nums">{formatCents(item.lineTotalCents)}</span>
            </li>
          ))}
        </ul>
        <dl className="grid gap-1">
          <Row label="Subtotal">{formatCents(order.totals.subtotalCents)}</Row>
          <Row label="Shipping">
            {order.totals.shippingCents === 0 ? "Free" : formatCents(order.totals.shippingCents)}
          </Row>
          <Row label="Total">
            <span className="font-semibold">{formatCents(order.totals.totalCents)}</span>
          </Row>
          <Row label="incl. 7% VAT">{formatCents(order.totals.vatCents)}</Row>
        </dl>
      </section>

      <section aria-label="History" className="grid gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">History</h3>
        <ol className="grid gap-1.5 border-l border-line pl-4">
          {[...order.history].reverse().map((event) => (
            <li key={`${event.status}-${event.at}`} className="flex justify-between gap-4">
              <span>{ADMIN_ORDER_STATUS_LABEL[event.status]}</span>
              <time dateTime={event.at} className="text-ink-muted tabular-nums">
                {formatDateTime(event.at)}
              </time>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function DrawerContent({ orderId }: { orderId: string }) {
  const query = useQuery({
    queryKey: adminKeys.order(orderId),
    queryFn: ({ signal }) => endpoint("admin.orders.get", { params: { id: orderId }, signal }),
  });

  if (query.isPending) {
    return (
      <SkeletonGroup label="Loading the order…" className="grid gap-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </SkeletonGroup>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title={
          query.error instanceof ApiError && query.error.statusCode === 404
            ? "Order not found"
            : "Couldn't load this order"
        }
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <OrderBody order={query.data} />;
}

function DrawerFooter({ orderId }: { orderId: string }) {
  // Same cache entry as the body: no second request.
  const query = useQuery({
    queryKey: adminKeys.order(orderId),
    queryFn: ({ signal }) => endpoint("admin.orders.get", { params: { id: orderId }, signal }),
  });
  return query.data ? <StatusActions key={query.data.status} order={query.data} /> : null;
}

/** Order detail in a side drawer. Kept mounted while closing so the slide-out can play. */
export function OrderDrawer({ orderId, onClose }: { orderId?: string; onClose: () => void }) {
  const [shown, setShown] = useState(orderId);
  if (orderId && orderId !== shown) setShown(orderId);

  const number = useQuery({
    queryKey: adminKeys.order(shown ?? ""),
    queryFn: ({ signal }) => endpoint("admin.orders.get", { params: { id: shown! }, signal }),
    enabled: Boolean(shown),
    select: (order) => order.number,
  }).data;

  return (
    <Drawer
      open={Boolean(orderId)}
      onClose={onClose}
      title={<span className="font-mono">{number ?? "Order"}</span>}
      footer={shown ? <DrawerFooter orderId={shown} /> : undefined}
    >
      {shown && <DrawerContent orderId={shown} />}
    </Drawer>
  );
}
