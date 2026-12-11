import type { SupportRequest } from "@shelfwise/shared";

export type SupportStatus = SupportRequest["status"];
export type InboxFilter = "ALL" | SupportStatus;
