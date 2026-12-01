"use client";

import { useId, useState } from "react";

import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client";

export interface FacetOption {
  /** What goes in the URL: an author's slug, a publisher's name. */
  value: string;
  label: string;
  count: number;
}

/** How many options show before you type. */
export const FACET_VISIBLE = 6;

/**
 * The options to show for what's typed: with nothing typed, the ones with the most books;
 * otherwise names with a word starting with the text (case and accents ignored), A–Z as
 * given. Pure, for tests.
 */
export function visibleFacetOptions(
  options: FacetOption[],
  typed: string,
  limit = FACET_VISIBLE,
): FacetOption[] {
  const fold = (text: string) =>
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const query = fold(typed.trim());
  if (!query) return [...options].sort((a, b) => b.count - a.count).slice(0, limit);
  return options
    .filter((o) => {
      const label = fold(o.label);
      // "le guin" finds "Ursula K. Le Guin"; "guin" too.
      return (
        label.startsWith(query) ||
        label.split(/[\s\-.,&']+/).some((w) => w.startsWith(query)) ||
        label.includes(` ${query}`)
      );
    })
    .slice(0, limit);
}

interface FacetPickerProps {
  legend: string;
  /** "authors", "publishers": for the placeholder and the "more" hint. */
  noun: "authors" | "publishers";
  options: FacetOption[];
  /** The URL's value, or null. */
  selected: string | null;
  onSelect: (value: string | undefined) => void;
}

/**
 * One choice from a long list (a genre can have hundreds of authors): the selected one
 * with a way to clear it, or a box to narrow the list and the best matches as buttons.
 */
export function FacetPicker({ legend, noun, options, selected, onSelect }: FacetPickerProps) {
  const [typed, setTyped] = useState("");
  const inputId = useId();
  const t = useT();

  if (selected !== null) {
    // An author outside this genre (or a hand-typed URL) still shows, by its raw value.
    const label = options.find((o) => o.value === selected)?.label ?? selected;
    return (
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">
          {legend}
        </legend>
        <div className="flex items-center justify-between gap-2 rounded-sm bg-surface-sunken px-2 py-1.5 text-sm font-medium text-ink">
          <span className="min-w-0 truncate">{label}</span>
          <button
            type="button"
            onClick={() => onSelect(undefined)}
            aria-label={t("facet.remove", { legend, label })}
            className="grid size-6 shrink-0 place-items-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:size-11"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </fieldset>
    );
  }

  if (options.length === 0) return null;

  const shown = visibleFacetOptions(options, typed);
  const hidden = options.length - shown.length;

  return (
    <fieldset className="grid gap-1">
      <legend className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">
        {legend}
      </legend>
      {options.length > FACET_VISIBLE && (
        <>
          <label htmlFor={inputId} className="sr-only">
            {t(`facet.find.${noun}`)}
          </label>
          <Input
            id={inputId}
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.currentTarget.value)}
            placeholder={t(`facet.find.${noun}`)}
            autoComplete="off"
            className="mb-1 h-9 pointer-coarse:h-11"
          />
        </>
      )}
      <ul className="grid gap-0.5" aria-live="polite">
        {shown.map((option) => (
          <li key={option.value}>
            <button
              type="button"
              onClick={() => onSelect(option.value)}
              className="flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:min-h-11"
            >
              <span className="min-w-0 truncate">{option.label}</span>
              <span className="text-xs text-ink-muted tabular-nums">{option.count}</span>
            </button>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="px-2 py-1.5 text-sm text-ink-muted">
            {t(`facet.none.${noun}`, { typed: typed.trim() })}
          </li>
        )}
      </ul>
      {hidden > 0 && !typed.trim() && (
        <p className="px-2 text-xs text-ink-muted">{t(`facet.more.${noun}`, { count: hidden })}</p>
      )}
    </fieldset>
  );
}
