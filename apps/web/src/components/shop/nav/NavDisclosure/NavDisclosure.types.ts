import type { ReactNode } from "react";

export interface NavDisclosureProps {
  label: ReactNode;
  /** Accessible name when `label` isn't plain text. */
  ariaLabel?: string;
  children: ReactNode;
  align?: "start" | "end";
  /** Make it static to place the panel against an ancestor instead of the trigger. */
  rootClassName?: string;
  panelClassName?: string;
  buttonClassName?: string;
  chevronClassName?: string;
  drop?: "deep" | "short";
  /** Shift a start-aligned panel left when it would run past the window's right edge. */
  keepInView?: boolean;
  tone?: "frame" | "paper";
}
