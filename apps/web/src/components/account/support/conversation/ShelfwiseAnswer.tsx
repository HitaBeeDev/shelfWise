"use client";

import { useFormat } from "@/i18n/client/use-format";

export function ShelfwiseAnswer({
  answer,
  answeredAt,
}: {
  answer: string;
  answeredAt: string | null;
}) {
  const format = useFormat();
  return (
    <div className="grid gap-1.5 border-l border-ink pl-4">
      <p className="flex flex-wrap gap-x-3 text-xs text-ink-muted">
        <span className="font-medium text-ink">Shelfwise</span>
        {answeredAt && <time dateTime={answeredAt}>{format.dateTime(answeredAt)}</time>}
      </p>
      <p className="whitespace-pre-line">{answer}</p>
    </div>
  );
}
