"use client";

import { useId, useRef, useState } from "react";

import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Chevron } from "../Chevron";
import { rangeLabel } from "../data/range-label";
import { DateRangePanel } from "./DateRangePanel";
import { useDismissable } from "./useDismissable";

export function DateRange({
  from,
  to,
  onChange,
}: {
  from: string | undefined;
  to: string | undefined;
  onChange: (from: string | undefined, to: string | undefined) => void;
}) {
  const t = useT();
  const format = useFormat();
  const id = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };
  useDismissable(open, rootRef, close);
  const label = rangeLabel(from, to, (d) => format.shortDate(`${d}T12:00:00Z`), {
    any: t("archive.anyDate"),
    from: t("archive.fromWord"),
    until: t("archive.untilWord"),
  });

  return (
    <div ref={rootRef} className="sm:relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-2 border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink",
          from || to ? "border-ink text-ink" : "border-ink/30 text-ink hover:border-ink",
        )}
      >
        <span className="sr-only">{t("archive.dateRange")}: </span>
        {label}
        <Chevron
          className={cn("size-3.5 transition-[rotate] duration-200", open && "rotate-180")}
        />
      </button>
      {open && (
        <DateRangePanel
          id={id}
          from={from}
          to={to}
          onChange={onChange}
          onApply={() => close(true)}
        />
      )}
    </div>
  );
}
