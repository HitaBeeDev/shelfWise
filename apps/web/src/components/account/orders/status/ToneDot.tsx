import { cn } from "@/lib/utils";

import type { StatusTone } from "../data/status-tone";
import { DOT } from "./tone-dot-colours";

export function ToneDot({ tone }: { tone: StatusTone }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-2 shrink-0",
        tone === "inactive" ? "rounded-full border border-ink/50" : "rounded-full",
        tone !== "inactive" && DOT[tone],
      )}
    />
  );
}
