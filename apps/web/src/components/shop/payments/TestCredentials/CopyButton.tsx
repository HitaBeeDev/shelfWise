"use client";

import { useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

export const COPIED_MS = 1500;

export type CopyState = "idle" | "copied" | "failed";

/**
 * If the clipboard refuses, it says so and the value stays selectable by hand.
 */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const t = useT();
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), COPIED_MS);
  };

  const icon =
    "absolute inset-0 m-auto size-3.5 transition-[opacity,scale] duration-150 ease-page motion-reduce:transition-none";
  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={t("methods.try.copy", { label })}
        className="relative grid size-7 shrink-0 place-items-center text-ink-muted transition-colors duration-(--motion-fast) hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
      >
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(icon, state === "copied" ? "scale-75 opacity-0" : "opacity-100")}
        >
          <rect
            x="5.5"
            y="5.5"
            width="8"
            height="8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path d="M10.5 3.5v-1h-8v8h1" fill="none" stroke="currentColor" strokeWidth="1.25" />
        </svg>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(
            icon,
            "text-ink",
            state === "copied" ? "opacity-100" : "scale-75 opacity-0",
          )}
        >
          <path
            d="M3 8.5l3 3 7-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
        </svg>
      </button>
      <span role="status" className={cn("text-xs", state === "failed" ? "text-danger" : "sr-only")}>
        {state === "copied"
          ? t("methods.try.copied")
          : state === "failed"
            ? t("methods.try.copyFailed")
            : ""}
      </span>
    </>
  );
}
