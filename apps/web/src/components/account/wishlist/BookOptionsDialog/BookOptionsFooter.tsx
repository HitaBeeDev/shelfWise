"use client";

import { useT } from "@/i18n/client/use-t";

import { squareButton } from "../WishlistDialog/square-button";

interface BookOptionsFooterProps {
  removeLabel: string;
  disabled: boolean;
  onRemove: () => void;
  onDone: () => void;
}

export function BookOptionsFooter({
  removeLabel,
  disabled,
  onRemove,
  onDone,
}: BookOptionsFooterProps) {
  const t = useT();
  return (
    <>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={removeLabel}
        className="mr-auto text-sm text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {t("common.remove")}
      </button>
      <button type="button" onClick={onDone} className={squareButton("ink")}>
        {t("wishPage.done")}
      </button>
    </>
  );
}
