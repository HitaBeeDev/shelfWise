"use client";

import { SEARCH_QUERY_MAX_LENGTH } from "@shelfwise/shared";
import type { FocusEventHandler, KeyboardEventHandler, Ref } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  ref: Ref<HTMLInputElement>;
  value: string;
  onValueChange: (value: string) => void;
  onFocus: FocusEventHandler<HTMLInputElement>;
  onBlur: FocusEventHandler<HTMLInputElement>;
  onKeyDown: KeyboardEventHandler<HTMLInputElement>;
  autoFocus: boolean | undefined;
  listId: string;
  expanded: boolean;
  activeDescendant: string | undefined;
  describedBy: string;
  invalid: boolean;
  placeholder: string | undefined;
  className: string;
}

export function SearchInput({
  ref,
  value,
  onValueChange,
  onFocus,
  onBlur,
  onKeyDown,
  autoFocus,
  listId,
  expanded,
  activeDescendant,
  describedBy,
  invalid,
  placeholder,
  className,
}: SearchInputProps) {
  const t = useT();
  return (
    <input
      ref={ref}
      type="search"
      name="q"
      maxLength={SEARCH_QUERY_MAX_LENGTH}
      value={value}
      onChange={(e) => onValueChange(e.currentTarget.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      autoFocus={autoFocus}
      autoComplete="off"
      enterKeyHint="search"
      role="combobox"
      aria-expanded={expanded}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={activeDescendant}
      aria-label={t("search.label")}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      placeholder={placeholder}
      className={cn(
        "w-full min-w-0 bg-transparent text-ink placeholder:text-ink-muted focus:outline-none",
        "[&::-webkit-search-cancel-button]:hidden",
        className,
      )}
    />
  );
}
