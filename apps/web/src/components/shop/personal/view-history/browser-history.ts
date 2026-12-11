import { clearRecentlyViewed } from "@/lib/recently-viewed/clear-recently-viewed";
import { rememberViewed } from "@/lib/recently-viewed/remember-viewed";
import { setRememberingViews } from "@/lib/recently-viewed/set-remembering-views";

import type { ViewHistory } from "./view-history.types";

/** Signed out: the list lives in this browser only. */
export function browserHistory(
  browser: { remembering: boolean; viewed: string[] },
  refresh: () => void,
): ViewHistory {
  return {
    remembering: browser.remembering,
    browserViewed: browser.viewed,
    setRemembering: (on) => {
      setRememberingViews(on);
      refresh();
    },
    setRememberingAsync: (on) => {
      setRememberingViews(on);
      refresh();
      return Promise.resolve();
    },
    record: (id) => {
      if (browser.remembering) rememberViewed(id);
    },
    clear: () => {
      clearRecentlyViewed();
      refresh();
    },
    pending: false,
  };
}
