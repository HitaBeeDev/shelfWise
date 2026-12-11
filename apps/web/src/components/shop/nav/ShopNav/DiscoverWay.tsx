import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import type { MessageKey } from "@/i18n/messages/messages.types";

import { Arrow } from "../../home/Arrow";

interface DiscoverWayProps {
  href: string;
  label: MessageKey;
  note: MessageKey;
  position: number;
}

export function DiscoverWay({ href, label, note, position }: DiscoverWayProps) {
  return (
    <li className="border-b border-ink/15 last:border-0">
      <Link
        href={href}
        className="group/way grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-2 px-1.5 py-2 text-ink transition-colors duration-[170ms] ease-page hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none"
      >
        <span
          aria-hidden
          className="self-start pt-[0.2rem] text-[0.6875rem] font-medium text-vermilion-deep tabular-nums"
        >
          {String(position + 1).padStart(2, "0")}
        </span>
        <span className="grid min-w-0 transition-[translate] duration-[170ms] ease-page group-hover/way:translate-x-0.5 group-focus-visible/way:translate-x-0.5 motion-reduce:transition-none">
          <span className="text-[0.9375rem] leading-snug font-medium">
            <T k={label} />
          </span>
          <span className="truncate text-xs leading-snug text-ink-muted">
            <T k={note} />
          </span>
        </span>
        <Arrow className="size-3.5 text-ink/70 transition-[translate,color] duration-[170ms] ease-page group-hover/way:translate-x-1 group-hover/way:text-ink group-focus-visible/way:translate-x-1 motion-reduce:transition-none" />
      </Link>
    </li>
  );
}
