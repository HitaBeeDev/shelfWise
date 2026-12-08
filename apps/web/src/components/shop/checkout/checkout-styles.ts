import { cn } from "@/lib/utils";

/**
 * ★ The checkout's few control styles, in one place: the tall uppercase action (ink for
 * every step, lime only for the binding order), the selectable row (delivery mode,
 * shipping method, payment method) and the quiet text action.
 */
export const stepAction = (tone: "ink" | "lime" = "ink") =>
  cn(
    "group/act inline-flex h-[3.125rem] items-center justify-between gap-8 justify-self-start px-5",
    "text-[0.8125rem] font-medium tracking-[0.06em] uppercase",
    "transition-[background-color,scale] duration-[180ms] ease-page active:scale-[0.985] active:duration-[80ms]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    "disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none",
    tone === "ink" ? "bg-ink text-paper hover:bg-ink/88" : "bg-lime text-ink hover:bg-lime/85",
  );

/** The arrow inside `stepAction`, nudging on hover. */
export const actionArrow =
  "size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/act:translate-x-1 motion-reduce:transition-none";

/** A selectable row: thin neutral border, ink when chosen, the native radio in ink. */
export const choiceRow = cn(
  "flex cursor-pointer items-start gap-3 border border-line px-4 py-3",
  "transition-[border-color,background-color] duration-[180ms] ease-page",
  "hover:border-ink/50 has-checked:border-ink has-checked:bg-surface/60",
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink",
  "has-disabled:cursor-not-allowed has-disabled:opacity-55",
  "[&_input[type=radio]]:mt-0.5 [&_input[type=radio]]:size-4 [&_input[type=radio]]:shrink-0 [&_input[type=radio]]:accent-ink",
);

export const textAction =
  "text-sm text-ink underline decoration-ink/30 underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
