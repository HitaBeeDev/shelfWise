"use client";

import type { CSSProperties, KeyboardEvent } from "react";

import { useT } from "@/i18n/client/use-t";

import { Arrow } from "../Arrow";
import type { Mood } from "../home-data/load-moods";
import { ROW } from "./mood-room.constants";
import { MoodOption } from "./MoodOption";

interface MoodIndexProps {
  idPrefix: string;
  moods: Mood[];
  current: number;
  onChoose: (i: number) => void;
}

/** Hairline rules, numbered rows of one height; the arrow travels to the chosen one. */
export function MoodIndex({ idPrefix, moods, current, onChoose }: MoodIndexProps) {
  const t = useT();
  const onKeyDown = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + moods.length) % moods.length;
    onChoose(next);
    document.getElementById(`${idPrefix}-${next}`)?.focus();
  };
  return (
    <ul
      aria-label={t("home.mood.pick")}
      style={{ "--row": ROW } as CSSProperties}
      className="relative grid content-start border-t border-current/30 lg:col-span-5"
    >
      <span
        aria-hidden
        style={{ translate: `0 calc(${current} * var(--row))` }}
        className="pointer-events-none absolute top-0 right-0 grid h-(--row) place-items-center transition-[translate] duration-[320ms] ease-page"
      >
        <Arrow className="size-5" />
      </span>
      {moods.map((m, i) => (
        <MoodOption
          key={m.key}
          id={`${idPrefix}-${i}`}
          position={i}
          label={t(`mood.${m.key}.label`)}
          on={i === current}
          onChoose={() => onChoose(i)}
          onKeyDown={(e) => onKeyDown(e, i)}
        />
      ))}
    </ul>
  );
}
