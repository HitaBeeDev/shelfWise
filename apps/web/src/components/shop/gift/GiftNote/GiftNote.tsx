import type { GiftOptions } from "@shelfwise/shared";

import { T } from "@/i18n/client/T";
import { cn } from "@/lib/utils";

import { GiftIcon } from "./GiftIcon";

/**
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
