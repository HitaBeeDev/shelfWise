"use client";

import type { SupportRequest } from "@shelfwise/shared";

import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { RequestStatus } from "./RequestStatus";

interface ConversationToggleProps {
  request: Pick<
    SupportRequest,
    "topic" | "message" | "answer" | "createdAt" | "answeredAt" | "status"
  >;
  open: boolean;
  panelId: string;
  onToggle: () => void;
}

export function ConversationToggle({ request, open, panelId, onToggle }: ConversationToggleProps) {
  const t = useT();
  const format = useFormat();
  const latestAt = request.answeredAt ?? request.createdAt;

  return (
    <h3>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={cn(
          "group grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-1 py-4 text-left",
          "transition-colors duration-180 ease-page hover:bg-ink/[0.025] sm:grid-cols-[minmax(0,1fr)_8rem_9rem_auto] sm:items-center",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
        )}
      >
        <span className="grid min-w-0 gap-0.5">
          <span className="font-medium">{t(`supportTopic.${request.topic}`)}</span>
          <span className="line-clamp-2 text-sm text-ink-muted sm:line-clamp-1">
            {request.answer && <span className="text-ink">Shelfwise: </span>}
            {request.answer ?? request.message}
          </span>
        </span>
        <span className="col-start-1 text-sm text-ink-muted tabular-nums sm:col-start-auto">
          <time dateTime={latestAt}>{format.date(latestAt)}</time>
        </span>
        <RequestStatus status={request.status} />
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(
            "col-start-2 row-start-1 size-4 text-ink-muted transition-[translate,rotate,color] duration-180 ease-page group-hover:text-ink motion-reduce:transition-none sm:col-start-auto sm:row-start-auto",
            open ? "rotate-90" : "group-hover:translate-x-[3px]",
          )}
        >
          <path d="M6 3.5l4.5 4.5L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </h3>
  );
}
