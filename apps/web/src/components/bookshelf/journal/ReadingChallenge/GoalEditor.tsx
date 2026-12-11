"use client";

import { READING_GOAL_MAX, type ReadingGoal } from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { GoalInput } from "./GoalInput";
import { IVORY_MUTED } from "./ReadingChallenge.constants";
import { RemoveGoalButton } from "./RemoveGoalButton";
import { useGoalSave } from "./use-goal-save";

export function GoalEditor({
  year,
  goal,
  onDone,
}: {
  year: number;
  goal: ReadingGoal | null;
  /** Null when nothing changed. */
  onDone: (confirmation: string | null) => void;
}) {
  const t = useT();
  const id = useId();
  const errorId = useId();
  const [value, setValue] = useState(goal ? String(goal.target) : "");
  const [invalid, setInvalid] = useState(false);
  const { save, busy } = useGoalSave(year, onDone);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > READING_GOAL_MAX) {
      setInvalid(true);
      return;
    }
    if (goal?.target === n) return onDone(null);
    void save(n);
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      onKeyDown={(e) => {
        if (e.key === "Escape") onDone(null);
      }}
      className="grid gap-3"
    >
      <label htmlFor={id} className={cn("text-sm", IVORY_MUTED)}>
        {t("challenge.goalLabel", { year })}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <GoalInput
          id={id}
          errorId={errorId}
          value={value}
          invalid={invalid}
          onChange={(next) => {
            setValue(next);
            setInvalid(false);
          }}
        />
        <button
          type="submit"
          disabled={busy}
          className="h-11 bg-lime px-4 text-xs font-semibold tracking-[0.08em] text-[#171714] uppercase transition-opacity duration-(--motion-fast) hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime disabled:opacity-60"
        >
          {busy ? t("challenge.saving") : t("challenge.save")}
        </button>
        <button
          type="button"
          onClick={() => onDone(null)}
          className={cn(
            "h-11 px-3 text-sm hover:text-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-lime",
            IVORY_MUTED,
          )}
        >
          {t("common.cancel")}
        </button>
        {goal && <RemoveGoalButton disabled={busy} onRemove={() => void save(null)} />}
      </div>
      {invalid && (
        <p id={errorId} className="text-sm text-[#ef7a68]">
          {t("challenge.invalid", { max: READING_GOAL_MAX })}
        </p>
      )}
    </form>
  );
}
