"use client";

import {
  type OrderReturn,
  RETURN_REASON_LABEL,
  RETURN_STATUS_LABEL,
  RETURN_TRANSITIONS,
  type ReturnStatus,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { formatDateTime } from "@/lib/order-status";

const ACTION: Partial<Record<ReturnStatus, string>> = {
  APPROVED: "Approve",
  REJECTED: "Reject",
  RECEIVED: "Mark received (restock)",
  REFUND_STARTED: "Refund",
  REPLACEMENT_SENT: "Replacement sent",
};

/**
 * ★ Admin → Returns (CHECKLIST 25.9): the open returns, oldest first, each with the next
 * steps `RETURN_TRANSITIONS` allows. "Refund" gives the return's amount back through the
 * payment provider (a partial refund; the demo provider simulates it).
 */
export function AdminReturns() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const query = useQuery({
    queryKey: ["admin", "returns"],
    queryFn: ({ signal }) => endpoint("admin.returns.list", { signal }),
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReturnStatus }) =>
      endpoint("admin.returns.update", { params: { id }, body: { status } }),
    onSuccess: (r) => {
      toast({ title: `${r.number}: ${RETURN_STATUS_LABEL[r.status]}` });
      void queryClient.invalidateQueries({ queryKey: ["admin", "returns"] });
    },
    onError: (e) =>
      toast({
        title: "Couldn't update",
        description: e instanceof ApiError ? e.message : undefined,
        variant: "error",
      }),
  });

  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError)
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load returns"
        onRetry={() => void query.refetch()}
      />
    );
  if (query.data.returns.length === 0) {
    return <EmptyState title="No open returns" description="New returns show up here." />;
  }
  return (
    <ul className="grid gap-3">
      {query.data.returns.map((r: OrderReturn) => (
        <li key={r.id} className="grid gap-2 rounded-md border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              <span className="font-mono">{r.number}</span> · order{" "}
              <span className="font-mono">{r.orderNumber}</span> · {RETURN_REASON_LABEL[r.reason]}
            </p>
            <Badge variant="accent">{RETURN_STATUS_LABEL[r.status]}</Badge>
          </div>
          <p className="text-sm text-ink-muted">
            {r.items.map((i) => `${i.quantity} × ${i.title}`).join(", ")} ·{" "}
            {r.resolution === "REFUND" ? `refund ${formatCents(r.refundCents)}` : "replacement"} ·{" "}
            {r.photoCount} photo{r.photoCount === 1 ? "" : "s"} · {formatDateTime(r.createdAt)}
          </p>
          {r.description && <p className="text-sm">“{r.description}”</p>}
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
                    update.isPending &&
                    update.variables?.id === r.id &&
                    update.variables.status === next
                  }
                  onClick={() => update.mutate({ id: r.id, status: next })}
                >
                  {ACTION[next] ?? RETURN_STATUS_LABEL[next]}
                </Button>
              ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
