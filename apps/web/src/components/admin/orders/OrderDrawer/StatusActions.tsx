"use client";

import { allowedOrderActions, type Order, type UpdateOrderStatusInput } from "@shelfwise/shared";
import { useState } from "react";

import { Button } from "@/components/ui/Button";

import { CancelDialog } from "./CancelDialog";
import { ShipForm } from "./ShipForm";
import { useUpdateStatus } from "./use-update-status";

export function StatusActions({ order }: { order: Order }) {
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
