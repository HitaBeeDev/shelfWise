"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useFormat, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { routes } from "@/lib/routes";

const STATUS = {
  OPEN: { label: "supportStatus.OPEN", tone: "warning" },
  ANSWERED: { label: "supportStatus.ANSWERED", tone: "accent" },
  CLOSED: { label: "supportStatus.CLOSED", tone: "neutral" },
} as const satisfies Record<string, { label: MessageKey; tone: string }>;

/** ★ Account → Support (CHECKLIST 25.14): my messages and the shop's answers. */
export function SupportHistory() {
  const { user } = useUser();
  const query = useQuery({
    queryKey: ["support", user?.id],
    queryFn: ({ signal }) => endpoint("support.list", { signal }),
    enabled: Boolean(user),
  });
  const t = useT();
  const format = useFormat();
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError)
    return <ErrorState title={t("supportHistory.error")} onRetry={() => void query.refetch()} />;
  if (query.data.requests.length === 0) {
    return (
      <EmptyState
        title={t("supportHistory.empty")}
        description={t("supportHistory.emptyHint")}
        action={
          <Link href={routes.support()} className={buttonClasses({ variant: "secondary" })}>
            {t("supportHistory.contact")}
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
              <span className="font-mono">{r.number}</span> · {t(`supportTopic.${r.topic}`)}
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
            <Badge variant={STATUS[r.status].tone}>{t(STATUS[r.status].label)}</Badge>
          </div>
          <p className="text-xs text-ink-muted">{format.dateTime(r.createdAt)}</p>
          <p className="text-sm whitespace-pre-line">{r.message}</p>
          {r.answer && (
            <div className="grid gap-1 border-l-2 border-accent pl-3">
              <p className="text-xs text-ink-muted">
                Shelfwise · {r.answeredAt ? format.dateTime(r.answeredAt) : ""}
              </p>
              <p className="text-sm whitespace-pre-line">{r.answer}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
