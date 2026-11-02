import { cloneElement, type ReactElement, type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

const sides = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
} as const;

interface TooltipProps {
  content: ReactNode;
  /** One focusable element (button, link). It gets `aria-describedby`. */
  children: ReactElement<{ "aria-describedby"?: string }>;
  side?: keyof typeof sides;
}

/**
 * Short supplementary text on hover and keyboard focus. CSS-only, so it works in
 * Server Components. Never put essential information or interactive content in it.
 */
export function Tooltip({ content, children, side = "top" }: TooltipProps) {
  const id = useId();
  return (
    <span className="group/tooltip relative inline-flex">
      {cloneElement(children, { "aria-describedby": id })}
      <span
        role="tooltip"
        id={id}
        className={cn(
          "pointer-events-none absolute z-40 w-max max-w-60 rounded-sm bg-ink px-2 py-1 text-xs text-paper shadow-md",
          "invisible opacity-0 transition-opacity delay-150 duration-150",
          "group-focus-within/tooltip:visible group-focus-within/tooltip:opacity-100",
          "group-hover/tooltip:visible group-hover/tooltip:opacity-100",
          sides[side],
        )}
      >
        {content}
      </span>
    </span>
  );
}
