import type { GiftOptions } from "@shelfwise/shared";

import { T } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** A small wrapped-present mark; decorative, the text always says "Gift-wrapped". */
export function GiftIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      className={cn("size-3.5 shrink-0", className)}
    >
      <rect x="2" y="6" width="12" height="8" rx="1" />
      <path d="M1.5 4h13v2h-13zM8 4v10M8 4C6.5 1.5 4 2 4.5 3.5 5 4 8 4 8 4zm0 0c1.5-2.5 4-2 3.5-.5C11 4 8 4 8 4z" />
    </svg>
  );
}

/**
 * "Gift-wrapped" and the card's message, for a line that is a gift (cart, checkout, order
 * pages, admin). Nothing for a line that isn't. The message keeps its line breaks.
 */
export function GiftNote({ gift, className }: { gift: GiftOptions | null; className?: string }) {
  if (!gift) return null;
  return (
    <div className={cn("grid gap-0.5 text-xs text-ink-muted", className)}>
      <p className="flex items-center gap-1.5 font-medium text-ink">
        <GiftIcon className="text-accent" />
        <T k="giftNote.wrapped" />
      </p>
      {gift.message && (
        <p className="break-words whitespace-pre-line italic">
          <span className="sr-only">
            <T k="giftNote.card" />
          </span>
          “{gift.message}”
        </p>
      )}
    </div>
  );
}
