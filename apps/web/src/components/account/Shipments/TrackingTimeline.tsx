"use client";

import type { TrackingEvent } from "@shelfwise/shared";

import { useLang } from "@/i18n/client/use-lang";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import { time } from "./time";

export function TrackingTimeline({ events }: { events: TrackingEvent[] }) {
  const t = useT();
  const lang = useLang();
  const localize = useLocalizeMessage();
  return (
    <ol className="grid gap-3 border-l border-line pl-4">
      {[...events].reverse().map((e, i) => (
        <li key={`${e.kind}-${e.at}`} className="relative grid gap-0.5 text-sm">
          <span
            aria-hidden
            className={`absolute top-1.5 -left-[1.3rem] size-2 rounded-full ${i === 0 ? "bg-accent" : "bg-line-strong"}`}
          />
          <span className="font-medium text-ink">{t(`tracking.${e.kind}`)}</span>
          <span className="text-xs text-ink-muted">
            {time(e.at, lang)} · {localize(e.location)}
          </span>
          {e.detail && <span className="text-xs text-ink">{localize(e.detail)}</span>}
        </li>
      ))}
    </ol>
  );
}
