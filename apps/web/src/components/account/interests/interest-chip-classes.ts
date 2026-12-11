import { cn } from "@/lib/utils";

export const INTEREST_CHIP = cn(
  "border border-line px-2.5 py-1 text-sm text-ink-muted transition-colors duration-(--motion-fast) ease-page",
  "hover:border-ink hover:text-ink",
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink",
  "aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper",
  "disabled:cursor-not-allowed disabled:opacity-50",
);
