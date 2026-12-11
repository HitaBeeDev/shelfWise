"use client";

import type { SupportRequest } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";

import { requestsIn } from "../data/requests-in";
import type { InboxFilter } from "../inbox.types";
import { FilterTab } from "./FilterTab";

interface InboxFiltersProps {
  requests: readonly SupportRequest[];
  options: readonly { value: InboxFilter; label: MessageKey }[];
  active: InboxFilter;
  onSelect: (filter: InboxFilter) => void;
}

export function InboxFilters({ requests, options, active, onSelect }: InboxFiltersProps) {
  const t = useT();
  return (
    <div
      role="group"
      aria-label={t("inbox.filter.label")}
      className="flex flex-wrap gap-x-1 border-b border-line"
    >
      {options.map((option, index) => (
        <FilterTab
          key={option.value}
          label={t(option.label)}
          count={requestsIn(requests, option.value).length}
          on={active === option.value}
          first={index === 0}
          onSelect={() => onSelect(option.value)}
        />
      ))}
    </div>
  );
}
