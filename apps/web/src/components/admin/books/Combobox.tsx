"use client";

import { type KeyboardEvent, type ReactNode, useId, useState } from "react";

import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

export interface ComboboxOption {
  id: string;
  label: ReactNode;
  /** Text read by screen readers and used for the input after picking (if kept). */
  text: string;
  hint?: ReactNode;
}

interface ComboboxProps {
  /** id of the input, so a `<label htmlFor>` points at it. */
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: ComboboxOption[];
  onSelect: (option: ComboboxOption) => void;
  loading?: boolean;
  placeholder?: string;
  /** Shown when the query has text but nothing matched. */
  emptyText?: string;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * Search box with a suggestion list (WAI-ARIA combobox, list autocomplete). Up/Down move,
 * Enter picks, Escape closes. The caller owns the query text and the options.
 */
export function Combobox({
  id: idProp,
  value,
  onValueChange,
  options,
  onSelect,
  loading = false,
  placeholder,
  emptyText = "No matches.",
  invalid,
  describedBy,
}: ComboboxProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const showList = open && value.trim().length > 0;
  const activeIndex = Math.min(active, options.length - 1);

  const pick = (option: ComboboxOption) => {
    onSelect(option);
    setOpen(false);
    setActive(0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && showList) {
      // Never submit the surrounding form from the picker.
      e.preventDefault();
      const option = options[activeIndex];
      if (option) pick(option);
    } else if (e.key === "Escape" && showList) {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          showList && options[activeIndex] ? `${listId}-${activeIndex}` : undefined
        }
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => {
          onValueChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <ul
        id={listId}
        role="listbox"
        hidden={!showList}
        className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-sm border border-line bg-surface py-1 shadow-md"
      >
        {options.map((option, i) => (
          <li
            key={option.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === activeIndex}
            aria-label={option.text}
            // mousedown, not click: runs before the input's blur closes the list.
            onMouseDown={(e) => {
              e.preventDefault();
              pick(option);
            }}
            onMouseEnter={() => setActive(i)}
            className={cn(
              "grid cursor-pointer gap-0.5 px-3 py-2 text-sm text-ink",
              i === activeIndex && "bg-surface-sunken",
            )}
          >
            {option.label}
            {option.hint && <span className="text-xs text-ink-muted">{option.hint}</span>}
          </li>
        ))}
        {options.length === 0 && (
          <li role="presentation" className="px-3 py-2 text-sm text-ink-muted">
            {loading ? "Searching…" : emptyText}
          </li>
        )}
      </ul>
    </div>
  );
}
