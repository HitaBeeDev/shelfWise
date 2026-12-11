import { readRecentlyViewed } from "@/lib/recently-viewed/read-recently-viewed";

import type { HistoryUpdate } from "./view-history.types";

/** Turning the account's switch on brings this browser's list with it. */
export function switchUpdate(on: boolean): HistoryUpdate {
  return on ? { remembering: true, add: readRecentlyViewed() } : { remembering: false };
}
