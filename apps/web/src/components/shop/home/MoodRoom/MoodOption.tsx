"use client";

import type { KeyboardEvent } from "react";

import { pad2 } from "@/lib/pad2";
import { cn } from "@/lib/utils";

import { Arrow } from "../Arrow";

interface MoodOptionProps {
  id: string;
  position: number;
  label: string;
  on: boolean;
  onChoose: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
}

export function MoodOption({ id, position, label, on, onChoose, onKeyDown }: MoodOptionProps) {
  return (
    <li
      data-scroll="slide"
      data-scroll-delay={180 + position * 30}
      className="group/mood border-b border-current/30 transition-[border-color] duration-(--motion-fast) ease-page hover:border-current/70"
    >
      <button
        id={id}
        type="button"
        aria-pressed={on}
        onClick={onChoose}
        onKeyDown={onKeyDown}
        className="flex h-(--row) w-full items-center gap-4 pr-10 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
      >
        <span className="w-6 shrink-0 text-xs font-bold tabular-nums opacity-60">
          {pad2(position + 1)}
        </span>
        {/* Two type layers in one cell: plain sans at rest, italic serif when
            chosen. They cross-fade; the row never changes height. */}
        <span
          className={cn(
            "grid min-w-0 flex-1 items-center transition-[translate] duration-(--motion-fast) ease-page",
            !on && "group-hover/mood:translate-x-1",
          )}
        >
          <span
            aria-hidden={on}
            className={cn(
              "col-start-1 row-start-1 truncate text-[clamp(1.125rem,0.9rem+0.5vw,1.375rem)] font-medium tracking-[-0.01em] transition-[opacity,translate] ease-page",
              on
                ? "-translate-y-1 opacity-0 duration-(--motion-exit)"
                : "duration-(--motion-standard)",
            )}
          >
            {label}
          </span>
          <span
            aria-hidden={!on}
            className={cn(
              "col-start-1 row-start-1 truncate pb-[0.08em] font-editorial text-[clamp(1.375rem,0.9rem+1.4vw,2.125rem)] leading-none italic transition-[opacity,translate] ease-page",
              on
                ? "duration-(--motion-standard)"
                : "translate-y-1.5 opacity-0 duration-(--motion-exit)",
            )}
          >
            {label}
          </span>
        </span>
        {!on && (
          <Arrow className="-mr-7 size-4 shrink-0 -translate-x-1 opacity-0 transition-[opacity,translate] duration-(--motion-fast) ease-page group-hover/mood:translate-x-0 group-hover/mood:opacity-50" />
        )}
      </button>
    </li>
  );
}
