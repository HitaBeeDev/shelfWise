"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";

import type { JournalEvent } from "../data/journal-event.types";
import { describeEvent } from "./describeEvent";
import { KIND_LABEL } from "./journal-kind-labels";

export function EventRow({ event }: { event: JournalEvent }) {
  const t = useT();
  const format = useFormat();
  const thisYear = new Date().getFullYear() === new Date(event.at).getFullYear();
  const { href, main, extra } = describeEvent(event, t);
  return (
    <li className="group/row border-b border-line first:border-t">
      <Link
        href={href}
        className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-baseline gap-x-4 py-3 transition-colors duration-(--motion-fast) ease-page hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring @lg:grid-cols-[5.5rem_7rem_minmax(0,1fr)_auto]"
      >
        <time dateTime={event.at} className="text-xs text-ink-muted tabular-nums">
          {thisYear ? format.dayMonth(event.at) : format.shortDate(event.at)}
        </time>
        <span className="hidden text-xs font-semibold text-ink-muted uppercase @lg:block">
          {t(KIND_LABEL[event.kind])}
        </span>
        <span className="min-w-0">
          <span className="text-xs font-semibold text-ink-muted uppercase @lg:hidden">
            {t(KIND_LABEL[event.kind])} ·{" "}
          </span>
          {main}
          {extra && <span className="line-clamp-1 text-sm text-ink-muted">{extra}</span>}
        </span>
        <Arrow className="size-3.5 text-ink-muted transition-[translate,color] duration-(--motion-fast) ease-page group-hover/row:translate-x-(--hover-nudge) group-hover/row:text-ink" />
      </Link>
    </li>
  );
}
