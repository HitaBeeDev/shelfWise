"use client";

import {
  type OrderReturn,
  RETURN_STATUS_LABEL,
  RETURN_TRANSITIONS,
  type ReturnStatus,
} from "@shelfwise/shared";

import { Button } from "@/components/ui/Button";

import type { useUpdateReturn } from "./use-update-return";

const ACTION: Partial<Record<ReturnStatus, string>> = {
  APPROVED: "Approve",
  REJECTED: "Reject",
  RECEIVED: "Mark received (restock)",
  REFUND_STARTED: "Refund",
  REPLACEMENT_SENT: "Replacement sent",
};

/**
 * Actions come from `RETURN_TRANSITIONS`. "Refund" is a partial refund through the payment
 * provider.
 */
export function ReturnActions({
  r,
  update,
}: {
  r: OrderReturn;
  update: ReturnType<typeof useUpdateReturn>;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {RETURN_TRANSITIONS[r.status]
        .filter((next) =>
          r.resolution === "REFUND" ? next !== "REPLACEMENT_SENT" : next !== "REFUND_STARTED",
        )
        .map((next) => (
          <Button
            key={next}
            size="sm"
            variant={next === "REJECTED" ? "ghost" : "secondary"}
            loading={
              update.isPending && update.variables?.id === r.id && update.variables.status === next
            }
            onClick={() => update.mutate({ id: r.id, status: next })}
          >
            {ACTION[next] ?? RETURN_STATUS_LABEL[next]}
          </Button>
        ))}
    </div>
  );
}
