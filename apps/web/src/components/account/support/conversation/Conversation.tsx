"use client";

import type { SupportRequest } from "@shelfwise/shared";
import { useId, useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { ConversationToggle } from "./ConversationToggle";
import { ShelfwiseAnswer } from "./ShelfwiseAnswer";
import { YourMessage } from "./YourMessage";

export function Conversation({ request, isNew }: { request: SupportRequest; isNew: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(isNew);
  const panelId = useId();

  return (
    <li data-st-new={isNew ? "" : undefined} className="border-b border-line">
      <ConversationToggle
        request={request}
        open={open}
        panelId={panelId}
        onToggle={() => setOpen(!open)}
      />
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows] ease-page motion-reduce:transition-none",
          open ? "grid-rows-[1fr] duration-320" : "grid-rows-[0fr] duration-250",
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-[opacity,translate] ease-page motion-reduce:transition-none",
            open
              ? "translate-y-0 opacity-100 delay-50 duration-220"
              : "-translate-y-1.5 opacity-0 duration-120",
          )}
        >
          <div className="grid max-w-3xl gap-4 pb-5 text-sm">
            <YourMessage {...request} />
            {request.answer ? (
              <ShelfwiseAnswer answer={request.answer} answeredAt={request.answeredAt} />
            ) : (
              <p className="text-ink-muted">{t("inbox.noAnswer")}</p>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
