"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Arrow } from "../Arrow";
import type { Direction } from "../stacked-pager/stacked-pager.types";

export function ClubSteps({ onStep }: { onStep: (direction: Direction) => void }) {
  const t = useT();
  return (
    <span className="flex gap-2">
      {(["prev", "next"] as const).map((d) => (
        <button
          key={d}
          type="button"
          aria-label={t(d === "prev" ? "home.club.prev" : "home.club.next")}
          onClick={() => onStep(d)}
          className="group/step grid size-10 place-items-center rounded-full border-2 border-ink transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Arrow
            direction={d === "prev" ? "left" : "right"}
            className={cn(
              "size-4 transition-[translate] duration-(--motion-fast) ease-page",
              d === "prev" ? "group-hover/step:-translate-x-1" : "group-hover/step:translate-x-1",
            )}
          />
        </button>
      ))}
    </span>
  );
}
