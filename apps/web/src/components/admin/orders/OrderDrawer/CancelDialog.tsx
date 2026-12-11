"use client";

import { type CancelReason } from "@shelfwise/shared";
import { useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";
import { CANCEL_REASON_LABEL } from "@/lib/order-status/order-status.constants";

import { ActionProps } from "./OrderDrawer.types";

/** Reasons an admin can pick; PAYMENT_FAILED is set by the payment flow, never by hand. */
export const ADMIN_CANCEL_REASONS: CancelReason[] = ["CUSTOMER_REQUEST", "OUT_OF_STOCK", "ADMIN"];

export function CancelDialog({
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
