"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { Pick } from "../home-data/home-data.types";
import type { Direction } from "../stacked-pager/stacked-pager.types";

interface ClubMarksProps {
  picks: Pick[];
  index: number;
  onGo: (n: number, direction: Direction) => void;
}

export function ClubMarks({ picks, index, onGo }: ClubMarksProps) {
  const t = useT();
  return (
    <span className="flex items-center gap-1.5">
      {picks.map(({ book }, i) => (
        <button
          key={book.id}
          type="button"
          aria-label={t("home.club.goto", { n: i + 1, title: book.title })}
          aria-current={i === index ? "true" : undefined}
          onClick={() => onGo(i, i > index ? "next" : "prev")}
          className="group/mark grid h-6 w-5 place-items-center focus-visible:outline-2 focus-visible:outline-ink"
        >
          <span
            className={cn(
              "h-1 w-full origin-left bg-ink transition-[opacity,scale] duration-200 ease-page",
              i === index ? "opacity-100" : "scale-x-75 opacity-30 group-hover/mark:opacity-60",
            )}
          />
        </button>
      ))}
    </span>
  );
}
