import { setRememberingViews } from "@/lib/recently-viewed/set-remembering-views";

import { switchUpdate } from "./switch-update";
import type { HistoryUpdate, ViewHistory } from "./view-history.types";

interface AccountActions {
  update: (body: HistoryUpdate, onSuccess?: () => void) => void;
  updateAsync: (body: HistoryUpdate) => Promise<unknown>;
  clear: () => void;
  pending: boolean;
}

/** Signed in: the account is the truth, and this browser keeps no second copy. */
export function accountHistory(remembering: boolean, actions: AccountActions): ViewHistory {
  return {
    remembering,
    browserViewed: [],
    setRemembering: (on) => actions.update(switchUpdate(on), () => setRememberingViews(false)),
    setRememberingAsync: (on) =>
      actions.updateAsync(switchUpdate(on)).then(() => setRememberingViews(false)),
    record: (id) => {
      if (remembering) actions.update({ add: [id] });
    },
    clear: actions.clear,
    pending: actions.pending,
  };
}
