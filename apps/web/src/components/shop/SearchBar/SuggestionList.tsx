"use client";

import { Fragment } from "react";

import { useT } from "@/i18n/client/use-t";

import type { Option, SearchBarProps } from "./SearchBar.types";
import { suggestionListClasses } from "./suggestion-list-classes";
import { SuggestionGroupTitle } from "./SuggestionGroupTitle";
import { SuggestionOption } from "./SuggestionOption";

interface SuggestionListProps {
  listId: string;
  options: Option[];
  active: number;
  expanded: boolean;
  variant: NonNullable<SearchBarProps["variant"]>;
  onPick: (option: Option) => void;
  onActiveChange: (position: number) => void;
}

export function SuggestionList(props: SuggestionListProps) {
  const { listId, options, active, expanded, variant, onPick, onActiveChange } = props;
  const t = useT();
  return (
    <ul
      id={listId}
      role="listbox"
      aria-label={t("search.suggestions")}
      hidden={!expanded}
      className={suggestionListClasses(variant, expanded)}
    >
      {options.map((option, i) => (
        <Fragment key={option.id}>
          {(option.kind === "recent" || option.kind === "popular" || option.kind === "example") &&
            options[i - 1]?.kind !== option.kind && (
              <SuggestionGroupTitle
                kind={option.kind}
                first={i === 0}
                onCleared={() => onActiveChange(-1)}
              />
            )}
          <SuggestionOption
            option={option}
            position={i}
            listId={listId}
            selected={i === active}
            editorial={variant === "editorial"}
            onPick={onPick}
            onHover={onActiveChange}
          />
        </Fragment>
      ))}
    </ul>
  );
}
