import type { MessageKey } from "@/i18n/messages/messages.types";

import type { SupportStatus } from "../inbox.types";

/** Never colour alone. */
export const REQUEST_STATUS: Record<SupportStatus, { label: MessageKey; dot: string }> = {
  OPEN: { label: "supportStatus.OPEN", dot: "rounded-full bg-[#c08a2a]" },
  ANSWERED: { label: "supportStatus.ANSWERED", dot: "rounded-full bg-[#3f7a4f]" },
  CLOSED: { label: "supportStatus.CLOSED", dot: "rounded-full border border-ink/50" },
};
