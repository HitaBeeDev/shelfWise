/**
 * Headings compare loosely: case, spaces, underscores and hyphens don't matter
 * ("Book Name", "book_name" and "book-name" are one heading).
 */
export const headerKey = (h: string) =>
  h
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
