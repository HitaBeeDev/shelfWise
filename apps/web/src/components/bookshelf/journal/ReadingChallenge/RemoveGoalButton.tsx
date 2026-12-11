"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { IVORY_MUTED } from "./ReadingChallenge.constants";

export function RemoveGoalButton({
  disabled,
  onRemove,
}: {
  disabled: boolean;
  onRemove: () => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onRemove}
      className={cn(
        "ml-auto h-11 px-1 text-sm underline-offset-4 hover:text-[#f3f0e7] hover:underline focus-visible:outline-2 focus-visible:outline-lime",
        IVORY_MUTED,
      )}
    >
      {t("challenge.remove")}
    </button>
  );
}
