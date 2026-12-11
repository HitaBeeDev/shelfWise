import type { MessageKey } from "@/i18n/messages/messages.types";

import type { JournalEvent } from "../data/journal-event.types";

export const KIND_LABEL: Record<JournalEvent["kind"], MessageKey> = {
  saved: "edition.journal.saved",
  shelved: "edition.journal.shelved",
  followed: "edition.journal.followed",
  ordered: "edition.journal.ordered",
  giftCard: "edition.journal.giftCard",
};
