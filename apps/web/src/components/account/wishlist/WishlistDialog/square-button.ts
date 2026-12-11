import { cn } from "@/lib/utils";

export const squareButton = (tone: "ink" | "outline" | "quiet" = "outline") =>
  cn(
    "inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-medium whitespace-nowrap",
    "transition-[background-color,color,border-color] duration-(--motion-fast) ease-page",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50",
    tone === "ink" && "bg-ink text-paper hover:bg-ink/85",
    tone === "outline" && "border border-ink text-ink hover:bg-ink hover:text-paper",
    tone === "quiet" && "text-ink-muted hover:text-ink",
  );
