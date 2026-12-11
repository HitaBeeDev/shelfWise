"use client";

import { useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { FollowToggleIcon } from "./FollowToggleIcon";

/**
 * Optimistic; ignores further clicks while the API answers.
 */
export function FollowToggle({
  name,
  following,
  onToggle,
}: {
  name: string;
  following: boolean;
  onToggle: (next: boolean) => Promise<unknown>;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);

  const click = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onToggle(!following);
    } catch {
      // Rolled back; the toast says why.
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      aria-pressed={following}
      aria-label={t("circle.followName", { name })}
      aria-busy={busy || undefined}
      onClick={() => void click()}
      className={cn(
        "inline-flex h-9 min-w-[7.75rem] shrink-0 items-center justify-center gap-2 border px-3.5 text-xs font-semibold tracking-[0.06em] uppercase",
        "transition-[background-color,color,border-color] duration-[180ms] ease-page motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
        following
          ? "border-ink bg-ink text-paper hover:bg-ink/85"
          : "border-ink text-ink hover:bg-ink/6",
        busy && "cursor-progress",
      )}
    >
      <FollowToggleIcon following={following} />
      {following ? t("circle.following") : t("circle.follow")}
    </button>
  );
}
