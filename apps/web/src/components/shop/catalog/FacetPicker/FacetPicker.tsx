"use client";

import { useId, useState } from "react";

import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

import { FACET_VISIBLE } from "./FacetPicker.constants";
import type { FacetOption } from "./FacetPicker.types";
import { SelectedFacet } from "./SelectedFacet";
import { visibleFacetOptions } from "./visible-facet-options";

export interface FacetPickerProps {
  legend: string;
  noun: "authors" | "publishers";
  options: FacetOption[];
  selected: string | null;
  onSelect: (value: string | undefined) => void;
}

/**
 * For long lists: a genre can have hundreds of authors.
 */
export function FacetPicker({ legend, noun, options, selected, onSelect }: FacetPickerProps) {
  const [typed, setTyped] = useState("");
  const inputId = useId();
  const t = useT();

  if (selected !== null) {
    // An author outside this genre (or a hand-typed URL) still shows, by its raw value.
    const label = options.find((o) => o.value === selected)?.label ?? selected;
    return <SelectedFacet legend={legend} label={label} onRemove={() => onSelect(undefined)} />;
  }

  if (options.length === 0) return null;

  const shown = visibleFacetOptions(options, typed);
  const hidden = options.length - shown.length;

  return (
    <fieldset className="grid gap-1">
      <legend className="sr-only">{legend}</legend>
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
              {/* No count: it would be the shop's saved books, not the live catalog's (D11). */}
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
