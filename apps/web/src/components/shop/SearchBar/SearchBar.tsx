"use client";

import Form from "next/form";
import { useId, useRef } from "react";

import { useLocalizeHref } from "@/i18n/client/use-localize-href";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { ClearSearchButton } from "./ClearSearchButton";
import { EmptySearchHint } from "./EmptySearchHint";
import { placeholderKey } from "./placeholder-key";
import { RotatingPlaceholder } from "./RotatingPlaceholder";
import { SEARCH_FORM_CLASSES, variants } from "./SearchBar.constants";
import type { SearchBarProps } from "./SearchBar.types";
import { SearchIcon } from "./SearchIcon";
import { SearchInput } from "./SearchInput";
import { SubmitSearchButton } from "./SubmitSearchButton";
import { SuggestionsPanel } from "./SuggestionsPanel";
import { useSearchBox } from "./use-search-box";

/**
 * A plain GET form to `/search`, so it works before JavaScript, plus a WAI-ARIA combobox
 * of suggestions.
 */
export function SearchBar(props: SearchBarProps) {
  const { variant = "compact", rotatingPlaceholders } = props;
  const v = variants[variant];
  const t = useT();
  const localize = useLocalizeHref();
  const listId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const box = useSearchBox(props, inputRef);
  const { value, activeOption } = box;
  const rotating = rotatingPlaceholders !== undefined && rotatingPlaceholders.length > 1;

  return (
    <div className={cn("relative w-full", props.className)}>
      <Form
        action={localize("/search")}
        role="search"
        aria-busy={box.submitting}
        noValidate
        onSubmit={box.onSubmit}
        className={cn(SEARCH_FORM_CLASSES, v.form)}
      >
        <div className={cn("flex min-w-0 flex-1 items-center gap-2", v.row)}>
          <SearchIcon className={v.icon} />
          <div className="relative flex min-w-0 flex-1 items-center">
            <SearchInput
              ref={inputRef}
              value={value}
              onValueChange={box.onValueChange}
              onFocus={box.onFocus}
              onBlur={box.onBlur}
              onKeyDown={box.onKeyDown}
              autoFocus={props.autoFocus}
              listId={listId}
              expanded={box.suggestions.expanded}
              activeDescendant={activeOption ? `${listId}-${activeOption.id}` : undefined}
              describedBy={props.describedBy ? `${props.describedBy} ${hintId}` : hintId}
              invalid={box.emptyHint}
              placeholder={rotating ? undefined : t(placeholderKey(variant))}
              className={v.input}
            />
            {rotating && (
              <RotatingPlaceholder
                placeholders={rotatingPlaceholders}
                inUse={box.focused || value !== ""}
                shown={value === ""}
                className={v.input}
              />
            )}
          </div>
          {value !== "" && <ClearSearchButton onClear={box.onClear} />}
        </div>
        <SubmitSearchButton
          submitting={box.submitting}
          label={props.submitLabel}
          wrapperClassName={v.actions}
          className={v.button}
        />
      </Form>
      <EmptySearchHint id={hintId} shown={box.emptyHint} />
      <SuggestionsPanel
        suggestions={box.suggestions}
        variant={variant}
        listId={listId}
        active={box.active}
        onPick={box.go}
        onActiveChange={box.setActive}
        onClose={box.close}
      />
    </div>
  );
}
