"use client";

import type { SupportRequest } from "@shelfwise/shared";

import type { MessageKey } from "@/i18n/messages/messages.types";

import { Conversation } from "./conversation/Conversation";
import { InboxFilters } from "./filters/InboxFilters";
import type { InboxFilter } from "./inbox.types";

interface InboxListProps {
  requests: readonly SupportRequest[];
  present: readonly { value: InboxFilter; label: MessageKey }[];
  active: InboxFilter;
  visible: readonly SupportRequest[];
  onFilter: (filter: InboxFilter) => void;
  sent: string | null;
}

export function InboxList({ requests, present, active, visible, onFilter, sent }: InboxListProps) {
  return (
    <>
      {present.length > 2 && (
        <InboxFilters requests={requests} options={present} active={active} onSelect={onFilter} />
      )}
      <ul key={active} data-st-fade={active === "ALL" ? undefined : ""}>
        {visible.map((request) => (
          <Conversation key={request.id} request={request} isNew={request.number === sent} />
        ))}
      </ul>
    </>
  );
}
