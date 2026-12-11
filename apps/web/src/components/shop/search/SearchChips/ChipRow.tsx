import { Link } from "@/i18n/client/Link";
import { SearchText } from "@/i18n/client/SearchText";
import { T } from "@/i18n/client/T";
import type { MessageKey } from "@/i18n/messages/messages.types";
import { cn } from "@/lib/utils";

import { ChipRemoveLabel } from "../SearchChipText/ChipRemoveLabel";
import { isStrictConstraint } from "./is-strict-constraint";
import { searchHref } from "./search-href";
import { SearchChipsProps } from "./SearchChips.types";

export function ChipRow({
  title,
  hint,
  q,
  chips,
  ignored,
}: SearchChipsProps & { title: MessageKey; hint?: MessageKey }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-ink-muted">
        <T k={title} />:
      </span>
      <ul className="contents">
        {chips.map((chip) => (
          <li key={chip.constraint}>
            <Link
              href={searchHref(q, [...ignored, chip.constraint])}
              scroll={false}
              className={cn(
                "group inline-flex items-center gap-1.5 rounded-full border py-1 pr-1.5 pl-3 text-sm font-medium",
                isStrictConstraint(chip.constraint)
                  ? "border-discovery/30 bg-discovery-soft text-discovery hover:border-discovery"
                  : "border-line-strong bg-surface text-ink hover:border-ink",
                "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              <span className="sr-only">
                <ChipRemoveLabel label={chip.label} />
              </span>
              <span aria-hidden>
                <SearchText text={chip.label} />
              </span>
              <span
                aria-hidden
                className="grid size-5 place-items-center rounded-full opacity-70 group-hover:bg-ink/10 group-hover:opacity-100"
              >
                <svg viewBox="0 0 16 16" className="size-3">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {hint && (
        <span className="text-xs text-ink-muted">
          <T k={hint} />
        </span>
      )}
    </div>
  );
}
