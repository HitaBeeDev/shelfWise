import type { AuthorRole } from "@shelfwise/shared";

export const legend = "text-sm font-medium text-ink";

export const ROLE_LABEL: Record<AuthorRole, string> = {
  AUTHOR: "Author",
  TRANSLATOR: "Translator",
  EDITOR: "Editor",
};

/** The option id that means "create an author with the typed name". */
export const CREATE = "__create__";
