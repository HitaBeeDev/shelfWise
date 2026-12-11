import { cn } from "@/lib/utils";

import { frameReveal } from "./frame-reveal";
import type { NavDisclosureProps } from "./NavDisclosure.types";

interface PanelLook {
  paper: boolean;
  open: boolean;
  align: NonNullable<NavDisclosureProps["align"]>;
  drop: NonNullable<NavDisclosureProps["drop"]>;
  className: string | undefined;
}

export function panelClasses({ paper, open, align, drop, className }: PanelLook) {
  return cn(
    "absolute top-full z-40 mt-2 rounded-none",
    align === "end" ? "right-0" : "left-0",
    paper
      ? [
          // A reversed toggle mid-way turns the transition around rather than queuing.
          "border border-ink bg-paper shadow-[0_12px_32px_-16px_rgb(var(--shadow-color)/0.35)]",
          "transition-[opacity,translate,display] transition-discrete ease-page motion-reduce:transition-none",
          "starting:-translate-y-1.5 starting:opacity-0",
          open ? "duration-[240ms]" : "-translate-y-1 opacity-0 duration-150",
        ]
      : frameReveal(drop, open),
    className,
  );
}
