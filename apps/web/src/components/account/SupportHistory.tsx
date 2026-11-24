"use client";

import { SUPPORT_TOPIC_LABEL } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { useUser } from "@/components/providers/AuthProvider";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { formatDateTime } from "@/lib/order-status";
import { routes } from "@/lib/routes";

const STATUS = {
  OPEN: { label: "Waiting for us", tone: "warning" },
  ANSWERED: { label: "Answered", tone: "accent" },
  CLOSED: { label: "Closed", tone: "neutral" },
} as const;

/** ★ Account → Support (CHECKLIST 25.14): my messages and the shop's answers. */
export function SupportHistory() {
  const { user } = useUser();
  const query = useQuery({
    queryKey: ["support", user?.id],
    queryFn: ({ signal }) => endpoint("support.list", { signal }),
    enabled: Boolean(user),
  });
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError)
    return <ErrorState title="Couldn't load your requests" onRetry={() => void query.refetch()} />;
  if (query.data.requests.length === 0) {
    return (
      <EmptyState
        title="No messages yet"
        description="Questions you send us show up here, with our answers."
        action={
          <Link href={routes.support()} className={buttonClasses({ variant: "secondary" })}>
            Contact us
          </Link>
        }
      />
    );
  }
  return (
    <ul className="grid gap-3">
      {query.data.requests.map((r) => (
        <li key={r.id} className="grid gap-2 rounded-md border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              <span className="font-mono">{r.number}</span> · {SUPPORT_TOPIC_LABEL[r.topic]}
              {r.orderNumber && (
                <>
                  {" · "}
                  <Link
                    href={routes.accountOrder(r.orderNumber)}
                    className="font-mono text-accent hover:underline"
                  >
                    {r.orderNumber}
                  </Link>
                </>
              )}
            </p>
            <Badge variant={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
          </div>
          <p className="text-xs text-ink-muted">{formatDateTime(r.createdAt)}</p>
          <p className="text-sm whitespace-pre-line">{r.message}</p>
          {r.answer && (
            <div className="grid gap-1 border-l-2 border-accent pl-3">
              <p className="text-xs text-ink-muted">
                Shelfwise · {r.answeredAt ? formatDateTime(r.answeredAt) : ""}
              </p>
              <p className="text-sm whitespace-pre-line">{r.answer}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
