"use client";

import { useEffect, useId, useRef, useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

/** Roughly six lines of `text-lg` on a phone. */
const LIKELY_LONG = 320;

/**
 * Before hydration the length decides, so a short description never flashes the button.
 * Clamping only hides text visually; screen readers get all of it.
 */
export function ClampedText({
  text,
  lang,
  className,
}: {
  text: string;
  lang?: string;
  className?: string;
}) {
  const t = useT();
  const id = useId();
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(text.length > LIKELY_LONG);

  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  return (
    <div className="grid justify-items-start gap-2">
      <p id={id} ref={ref} lang={lang} className={cn(!open && "max-md:line-clamp-6", className)}>
        {text}
      </p>
      {(overflows || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="rounded-sm text-sm font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden pointer-coarse:py-1"
        >
          {t(open ? "common.showLess" : "common.readMore")}
        </button>
      )}
    </div>
  );
}
