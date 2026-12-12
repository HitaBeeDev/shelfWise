"use client";

import { useCallback, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { MenuChevron } from "./MenuChevron";
import type { NavDisclosureProps } from "./NavDisclosure.types";
import { panelClasses } from "./panel-classes";
import { triggerClasses } from "./trigger-classes";
import { useCloseOnOutside } from "./use-close-on-outside";
import { useKeepInView } from "./use-keep-in-view";

/**
 * Opens on click, never hover alone. No usePathname: that would need a Suspense boundary
 * on dynamic routes.
 */
export function NavDisclosure(props: NavDisclosureProps) {
  const { label, ariaLabel, children, align = "start", drop = "deep", tone = "frame" } = props;
  const paper = tone === "paper";
  const [open, setOpen] = useState(false);
  // Paper tone: whether the trigger was last pressed with a pointer. Browsers may still
  // match :focus-visible after a click (a focus that began on the keyboard, a restored
  // focus), so the ink frame is held back then and comes back with the next key press.
  const [byPointer, setByPointer] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useKeepInView(open, props.keepInView ?? false, panelRef);
  useCloseOnOutside(open, close, rootRef, buttonRef);

  return (
    <div
      ref={rootRef}
      className={cn("relative", props.rootClassName)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        onPointerDown={paper ? () => setByPointer(true) : undefined}
        onKeyDown={paper ? () => setByPointer(false) : undefined}
        // Leaving the trigger resets it: tabbing back, or Escape returning focus, shows the frame.
        onBlur={paper ? () => setByPointer(false) : undefined}
        data-pointer={paper && byPointer ? "" : undefined}
        className={triggerClasses(paper, props.buttonClassName)}
      >
        {label}
        <MenuChevron open={open} paper={paper} className={props.chevronClassName} />
      </button>
      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={panelClasses({ paper, open, align, drop, className: props.panelClassName })}
      >
        {children}
      </div>
    </div>
  );
}
