"use client";

import { type ReadingGoal, type ShelfEntry } from "@shelfwise/shared";
import { useEffect, useRef, useState } from "react";

import { readInYear } from "@/lib/bookshelf/read-in-year";
import { cn } from "@/lib/utils";

import { ChallengeHeading } from "./ChallengeHeading";
import { GoalEditor } from "./GoalEditor";
import { NoGoal } from "./NoGoal";
import { Progress } from "./Progress";
import { useNotice } from "./use-notice";

/**
 * The goal shown is always the saved one, never the field's suggestion. Numbers change only
 * once the fresh shelf is back from the API.
 */
export function ReadingChallenge({
  entries,
  goals,
  year,
}: {
  entries: ShelfEntry[];
  goals: ReadingGoal[];
  year: number;
}) {
  const goal = goals.find((g) => g.year === year) ?? null;
  const read = readInYear(entries, year);
  const [editing, setEditing] = useState(false);
  const [notice, confirm] = useNotice();

  // Leaving the editor puts focus back on the action that opened it.
  const panelRef = useRef<HTMLDivElement>(null);
  const returning = useRef(false);
  useEffect(() => {
    if (editing || !returning.current) return;
    returning.current = false;
    panelRef.current?.querySelector<HTMLElement>("[data-goal-action]")?.focus();
  }, [editing]);

  return (
    <section
      aria-labelledby="challenge-title"
      className={cn(
        // 13:1 contrast, the same in both themes.
        "bg-[#202940] text-[#f3f0e7]",
        "grid gap-x-10 gap-y-5 p-5 sm:px-7 sm:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:px-9",
      )}
    >
      <ChallengeHeading year={year} />

      <div
        ref={panelRef}
        className="grid content-center gap-3 lg:border-l lg:border-[#f3f0e7]/20 lg:pl-10"
      >
        {editing ? (
          <GoalEditor
            year={year}
            goal={goal}
            onDone={(text) => {
              setEditing(false);
              returning.current = true;
              if (text) confirm(text);
            }}
          />
        ) : goal ? (
          <Progress read={read} target={goal.target} year={year} onEdit={() => setEditing(true)} />
        ) : (
          <NoGoal read={read} year={year} onSet={() => setEditing(true)} />
        )}
        <p role="status" className="min-h-4 text-xs text-lime">
          {notice}
        </p>
      </div>
    </section>
  );
}
