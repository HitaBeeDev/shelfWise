import type { MessageKey } from "@/i18n/messages/messages.types";

import type { InboxFilter } from "./inbox.types";

export const INBOX_FILTERS: readonly { value: InboxFilter; label: MessageKey }[] = [
  { value: "ALL", label: "inbox.filter.all" },
  { value: "OPEN", label: "supportStatus.OPEN" },
  { value: "ANSWERED", label: "supportStatus.ANSWERED" },
  { value: "CLOSED", label: "supportStatus.CLOSED" },
];
