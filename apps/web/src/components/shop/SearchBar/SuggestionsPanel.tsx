"use client";

import { OverlayHeader } from "./OverlayHeader";
import { OverlayStatus } from "./OverlayStatus";
import type { Option, SearchBarProps } from "./SearchBar.types";
import { SuggestionList } from "./SuggestionList";
import { SuggestionOverlay } from "./SuggestionOverlay";
import type { useSearchSuggestions } from "./use-search-suggestions";

interface SuggestionsPanelProps {
  suggestions: ReturnType<typeof useSearchSuggestions>;
  variant: NonNullable<SearchBarProps["variant"]>;
  listId: string;
  active: number;
  onPick: (option: Option) => void;
  onActiveChange: (position: number) => void;
  onClose: () => void;
}

export function SuggestionsPanel(props: SuggestionsPanelProps) {
  const { suggestions: s, variant, listId, active, onPick, onActiveChange, onClose } = props;
  const list = (
    <SuggestionList
      listId={listId}
      options={s.options}
      active={active}
      expanded={s.expanded}
      variant={variant}
      onPick={onPick}
      onActiveChange={onActiveChange}
    />
  );
  if (variant !== "editorial") return list;
  return (
    <SuggestionOverlay shown={s.expanded || s.loading || s.noMatch || s.failed}>
      <OverlayHeader
        empty={s.empty}
        results={s.isPlaceholderData ? undefined : s.data}
        onClose={onClose}
      />
      <OverlayStatus
        loading={s.loading}
        noMatch={s.noMatch}
        failed={s.failed}
        onRetry={() => void s.refetch()}
      />
      {list}
    </SuggestionOverlay>
  );
}
