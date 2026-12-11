"use client";

import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";
import { cn } from "@/lib/utils";

export function Section({
  title,
  note,
  first = false,
}: {
  title: MessageKey;
  note: MessageKey;
  first?: boolean;
}) {
  const t = useT();
  return (
    <div className={cn("grid gap-1 pb-3", first ? "pt-1" : "mt-3 border-t-2 border-ink pt-4")}>
      <p className="text-[0.6875rem] font-black tracking-[0.12em] uppercase">{t(title)}</p>
      <p className="text-xs text-pretty text-ink-muted">{t(note)}</p>
    </div>
  );
}
