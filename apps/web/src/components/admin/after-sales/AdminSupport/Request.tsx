"use client";

import { SUPPORT_TOPIC_LABEL, type SupportRequest } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import { formatDateTime } from "@/lib/order-status/format-date-time";

export function Request({ request }: { request: SupportRequest }) {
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
