import type { JournalView } from "../journal/journal.types";

export const viewTabId = (view: JournalView) => `journal-tab-${view}`;
