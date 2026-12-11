import type { JournalView } from "../journal/journal.types";
import { JOURNAL_PANEL } from "./status-nav.constants";
import { viewTabId } from "./view-tab-id";

/** One tab stop: only the chosen tab is in the tab order. */
export function journalTabProps(
  id: JournalView,
  view: JournalView,
  onSelect: (view: JournalView) => void,
) {
  return {
    id: viewTabId(id),
    role: "tab" as const,
    type: "button" as const,
    "aria-selected": view === id,
    "aria-controls": JOURNAL_PANEL,
    tabIndex: view === id ? 0 : -1,
    onClick: () => onSelect(id),
  };
}
