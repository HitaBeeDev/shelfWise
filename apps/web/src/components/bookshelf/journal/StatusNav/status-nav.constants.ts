import type { JournalView } from "../journal/journal.types";

export const JOURNAL_PANEL = "journal-panel";

export const SECONDARY: {
  id: JournalView;
  label: "shelf.noStatus" | "shelf.all" | "shelf.history";
}[] = [
  { id: "NONE", label: "shelf.noStatus" },
  { id: "ALL", label: "shelf.all" },
  { id: "HISTORY", label: "shelf.history" },
];
