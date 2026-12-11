"use client";

import { type FormEvent, type KeyboardEvent, type RefObject, useState } from "react";

import { handleSuggestionKey } from "./handle-suggestion-key";
import type { SearchBarProps } from "./SearchBar.types";
import { useQuietFocus } from "./use-quiet-focus";
import { useSearchSuggestions } from "./use-search-suggestions";
import { useSubmitGuard } from "./use-submit-guard";
import { useSuggestionNavigation } from "./use-suggestion-navigation";
import { useSyncedDraft } from "./use-synced-draft";

export function useSearchBox(props: SearchBarProps, inputRef: RefObject<HTMLInputElement | null>) {
  const [emptyHint, setEmptyHint] = useState(false);
  const [value, setValue] = useSyncedDraft(props.defaultValue ?? "", props.syncKey, inputRef);
  const [focused, setFocused] = useState(false);
  const quietFocusRef = useQuietFocus(props.focusOnMount, inputRef);
  const { submitting, markSubmitted } = useSubmitGuard();
  const nav = useSuggestionNavigation((q) => {
    setValue(q);
    props.onExample?.(q);
  });
  const examples = props.examples ?? [];
  const editorial = props.variant === "editorial";
  const suggestions = useSearchSuggestions({ value, open: nav.open, examples, editorial });
  const activeOption = suggestions.expanded ? suggestions.options[nav.active] : undefined;

  return {
    ...nav,
    value,
    emptyHint,
    focused,
    activeOption,
    submitting,
    suggestions,
    onValueChange: (text: string) => {
      setValue(text);
      setEmptyHint(false);
      nav.setOpen(true);
      nav.setActive(-1);
    },
    onFocus: () => {
      setFocused(true);
      if (quietFocusRef.current) quietFocusRef.current = false;
      else nav.setOpen(true);
    },
    // Close after a click on an option has had time to register.
    onBlur: () => {
      setFocused(false);
      setTimeout(() => nav.setOpen(false), 120);
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) =>
      handleSuggestionKey(event, { ...suggestions, ...nav, value, activeOption }),
    onClear: () => {
      setValue("");
      nav.setActive(-1);
      inputRef.current?.focus();
    },
    onSubmit: (e: FormEvent<HTMLFormElement>) => {
      if (submitting) return e.preventDefault();
      if (value.trim() === "") {
        e.preventDefault();
        setEmptyHint(true);
        inputRef.current?.focus();
        return;
      }
      nav.setOpen(false);
      markSubmitted();
    },
  };
}
