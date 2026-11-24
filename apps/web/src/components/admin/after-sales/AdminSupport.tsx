"use client";

import { SUPPORT_TOPIC_LABEL, type SupportRequest } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { formatDateTime } from "@/lib/order-status";

/** ★ Admin → Support (CHECKLIST 25.9 / 25.14): open requests, answered by email. */
export function AdminSupport() {
  const query = useQuery({
    queryKey: ["admin", "support"],
    queryFn: ({ signal }) => endpoint("admin.support.list", { signal }),
  });
  if (query.isPending) return <Skeleton className="h-64 w-full" />;
  if (query.isError)
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load requests"
        onRetry={() => void query.refetch()}
      />
    );
  if (query.data.requests.length === 0) {
    return <EmptyState title="Inbox zero" description="No open support requests." />;
  }
  return (
    <ul className="grid gap-3">
      {query.data.requests.map((r) => (
        <Request key={r.id} request={r} />
      ))}
    </ul>
  );
}

function Request({ request }: { request: SupportRequest }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [answer, setAnswer] = useState("");
  const send = useMutation({
    mutationFn: () =>
      endpoint("admin.support.answer", {
        params: { id: request.id },
        body: { answer, close: true },
      }),
    onSuccess: () => {
      toast({ title: `Answered ${request.number}` });
      void queryClient.invalidateQueries({ queryKey: ["admin", "support"] });
    },
  });
  return (
    <li className="grid gap-2 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          <span className="font-mono">{request.number}</span> · {SUPPORT_TOPIC_LABEL[request.topic]}
          {request.orderNumber && (
            <>
              {" · order "}
              <span className="font-mono">{request.orderNumber}</span>
            </>
          )}
        </p>
        <Badge variant="warning">Open</Badge>
      </div>
      <p className="text-xs text-ink-muted">
        {formatDateTime(request.createdAt)}
        {request.attachmentCount > 0 && ` · ${request.attachmentCount} image(s)`}
      </p>
      <p className="text-sm whitespace-pre-line">{request.message}</p>
      <Textarea
        aria-label={`Answer to ${request.number}`}
        rows={3}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        placeholder="Your answer (emailed to the customer)"
      />
      <Button
        size="sm"
        className="justify-self-start"
        disabled={!answer.trim()}
        loading={send.isPending}
        onClick={() => send.mutate()}
      >
        Send answer and close
      </Button>
    </li>
  );
}
