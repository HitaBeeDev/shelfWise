"use client";

import { READING_GOAL_MAX, type ReadingGoal, type ShelfEntry } from "@shelfwise/shared";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";

import { RollingValue } from "@/components/account/edition/EditionMotion";
import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client";
import { readInYear } from "@/lib/bookshelf";
import { cn } from "@/lib/utils";

import { useBookshelf } from "../use-bookshelf";
import { challenge } from "./journal";

/** Midnight with warm ivory type (13:1), the same in both themes, as the overview's library. */
const FIELD = "bg-[#202940] text-[#f3f0e7]";
const IVORY_MUTED = "text-[#f3f0e7]/75";
/** How long "Goal saved" stays. */
const CONFIRM_MS = 1800;

/**
 * ★ The year's reading challenge: a compact midnight feature, "ONE PAGE / at a time."
 * beside the reader's real numbers. Books count when they are Read with a finish date in
 * this year (the shelf's own rule); the goal is the one saved for this year, never the
 * field's suggestion. With a goal: "4 / 12" in large regular numerals, the true
 * percentage (past 100 when the reader goes beyond it), a bar of small rectangular
 * segments lit in lime (one per book up to 24, then fewer, larger ones), and what's left.
 * Without one: how many books this year so far, and "Set your reading goal".
 *
 * Editing happens in place: a number field, saved through the API; only once the
 * fresh shelf is back do the numbers roll (220ms) and the segments light or dim one after
 * another to the new value (~450ms), with a quiet "Goal saved".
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
  const t = useT();
  const goal = goals.find((g) => g.year === year) ?? null;
  const read = readInYear(entries, year);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Leaving the editor puts focus back on the action that opened it.
  const panelRef = useRef<HTMLDivElement>(null);
  const returning = useRef(false);
  useEffect(() => {
    if (editing || !returning.current) return;
    returning.current = false;
    panelRef.current?.querySelector<HTMLElement>("[data-goal-action]")?.focus();
  }, [editing]);

  const confirm = (text: string) => {
    clearTimeout(timer.current);
    setNotice(text);
    timer.current = setTimeout(() => setNotice(null), CONFIRM_MS);
  };

  return (
    <section
      aria-labelledby="challenge-title"
      className={cn(
        FIELD,
        "grid gap-x-10 gap-y-5 p-5 sm:px-7 sm:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:px-9",
      )}
    >
      <div className="grid content-start gap-2.5">
        <p className="text-[0.6875rem] font-semibold tracking-[0.1em] text-lime uppercase">
          {t("challenge.kicker", { year })}
        </p>
        <h2
          id="challenge-title"
          className="text-[clamp(1.875rem,1.4rem+1.4vw,2.625rem)] leading-[0.88] tracking-[-0.045em]"
        >
          <span className="block font-black uppercase">{t("challenge.line1")}</span>
          <em className="block pb-[0.08em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
            {t("challenge.line2")}
            <span className="text-vermilion">.</span>
          </em>
        </h2>
        <p className={cn("max-w-sm text-sm leading-snug", IVORY_MUTED)}>
          {t("challenge.counts", { year })}
        </p>
      </div>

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

function Progress({
  read,
  target,
  year,
  onEdit,
}: {
  read: number;
  target: number;
  year: number;
  onEdit: () => void;
}) {
  const t = useT();
  const c = challenge(read, target);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="grid gap-1">
          <p className="flex items-baseline gap-2 tabular-nums">
            <RollingValue
              value={String(read)}
              className="text-[clamp(2.5rem,2rem+1.4vw,3.25rem)] leading-[0.9] font-normal tracking-[-0.04em]"
            />
            <span className="text-2xl font-normal text-[#f3f0e7]/70">
              / <RollingValue value={String(target)} />
            </span>
          </p>
          <p className={cn("text-sm", IVORY_MUTED)}>{t("challenge.completed", { year })}</p>
        </div>
        <div className="flex items-baseline gap-5">
          <RollingValue
            value={`${c.percent}%`}
            className="text-2xl font-normal text-lime tabular-nums"
          />
          <button
            type="button"
            data-goal-action=""
            onClick={onEdit}
            className="group/edit inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.06em] text-lime uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
          >
            {t("challenge.edit")}
            <Arrow className="size-3 transition-[translate] duration-(--motion-fast) ease-page group-hover/edit:translate-x-(--hover-nudge)" />
          </button>
        </div>
      </div>

      <Segments
        segments={c.segments}
        filled={c.filled}
        read={read}
        target={target}
        label={t("goal.aria", { year })}
      />

      <p className="font-editorial text-lg leading-tight italic">
        {c.beyond > 0
          ? t(c.beyond === 1 ? "challenge.beyond.one" : "challenge.beyond.other", {
              count: c.beyond,
            })
          : c.remaining === 0
            ? t("challenge.reached")
            : t(c.remaining === 1 ? "challenge.remaining.one" : "challenge.remaining.other", {
                count: c.remaining,
              })}
      </p>
    </>
  );
}

/**
 * The bar: small rectangles, lime when earned. When the value changes, the segments
 * between the old and the new value change one after another (~450ms in all, 180ms
 * each), lighting forwards or dimming backwards; on arrival it simply shows.
 */
function Segments({
  segments,
  filled,
  read,
  target,
  label,
}: {
  segments: number;
  filled: number;
  read: number;
  target: number;
  label: string;
}) {
  // The value before the last change (React's "information from previous renders").
  const [last, setLast] = useState(filled);
  const [from, setFrom] = useState(filled);
  if (filled !== last) {
    setFrom(last);
    setLast(filled);
  }
  const span = Math.max(1, Math.abs(filled - from));
  const step = Math.min(60, 450 / span);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={target}
      aria-valuenow={read}
      aria-valuetext={`${read} / ${target}`}
      className="flex h-3 gap-[3px] sm:gap-1"
    >
      {Array.from({ length: segments }, (_, i) => {
        const on = i < filled;
        const rising = from < filled && i >= from && i < filled;
        const falling = from > filled && i >= filled && i < from;
        const order = rising ? i - from : falling ? from - 1 - i : 0;
        return (
          <span
            key={i}
            style={{ transitionDelay: rising || falling ? `${order * step}ms` : "0ms" }}
            className={cn(
              "min-w-0 flex-1 transition-[background-color] duration-[180ms] ease-page motion-reduce:transition-none",
              on ? "bg-lime" : "bg-[#f3f0e7]/15",
            )}
          />
        );
      })}
    </div>
  );
}

function NoGoal({ read, year, onSet }: { read: number; year: number; onSet: () => void }) {
  const t = useT();
  return (
    <>
      <div className="grid gap-1">
        <p className="text-[clamp(2.5rem,2rem+1.4vw,3.25rem)] leading-[0.9] font-normal tracking-[-0.04em] tabular-nums">
          {read}
        </p>
        <p className={cn("text-sm", IVORY_MUTED)}>
          {t(read === 1 ? "challenge.readSoFar.one" : "challenge.readSoFar.other", {
            count: read,
            year,
          })}
        </p>
      </div>
      <p className="font-editorial text-lg leading-tight italic">
        {t("challenge.noGoal", { year })}
      </p>
      <button
        type="button"
        data-goal-action=""
        onClick={onSet}
        className="group/set inline-flex h-10 items-center gap-3 justify-self-start border border-lime px-4 text-xs font-semibold tracking-[0.08em] text-lime uppercase transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-lime hover:text-[#171714] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        {t("challenge.set")}
        <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/set:translate-x-(--hover-nudge)" />
      </button>
    </>
  );
}

/**
 * The goal, edited in place: a whole number from 1 to the API's maximum, saved through
 * the API; the panel only changes once the fresh shelf is in. "Remove goal" when there
 * is one. Escape or Cancel leaves it as it was.
 */
function GoalEditor({
  year,
  goal,
  onDone,
}: {
  year: number;
  goal: ReadingGoal | null;
  /** With the confirmation to show, or null when nothing changed. */
  onDone: (confirmation: string | null) => void;
}) {
  const t = useT();
  const shelf = useBookshelf();
  const id = useId();
  const errorId = useId();
  const [value, setValue] = useState(goal ? String(goal.target) : "");
  const [invalid, setInvalid] = useState(false);
  const busy = shelf.goal.isPending;

  const save = async (target: number | null) => {
    try {
      await shelf.goal.mutateAsync({ year, target });
      onDone(t(target === null ? "challenge.removed" : "challenge.saved"));
    } catch {
      // The toast says why; the editor stays open with what was typed.
    }
  };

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
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={READING_GOAL_MAX}
          value={value}
          autoFocus
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(e) => {
            setValue(e.currentTarget.value);
            setInvalid(false);
          }}
          className="h-11 w-28 border border-[#f3f0e7]/40 bg-transparent px-3 text-2xl font-normal text-[#f3f0e7] tabular-nums transition-[border-color] duration-(--motion-fast) hover:border-[#f3f0e7] focus-visible:border-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-lime aria-invalid:border-[#ef7a68]"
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
        {goal && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void save(null)}
            className={cn(
              "ml-auto h-11 px-1 text-sm underline-offset-4 hover:text-[#f3f0e7] hover:underline focus-visible:outline-2 focus-visible:outline-lime",
              IVORY_MUTED,
            )}
          >
            {t("challenge.remove")}
          </button>
        )}
      </div>
      {invalid && (
        <p id={errorId} className="text-sm text-[#ef7a68]">
          {t("challenge.invalid", { max: READING_GOAL_MAX })}
        </p>
      )}
    </form>
  );
}
