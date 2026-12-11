import type { ReactNode } from "react";

export interface NavDisclosureProps {
  label: ReactNode;
  /** Accessible name when `label` isn't plain text. */
  ariaLabel?: string;
  children: ReactNode;
  align?: "start" | "end";
  panelClassName?: string;
  buttonClassName?: string;
  drop?: "deep" | "short";
  /** Shift a start-aligned panel left when it would run past the window's right edge. */
  keepInView?: boolean;
  tone?: "frame" | "paper";
}
