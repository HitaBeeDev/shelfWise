/**
 * Goodreads writes ISBNs as ="0307265439" so spreadsheets keep the leading zero; the CSV
 * reader has already taken the quotes off, leaving =0307265439.
 */
export const isbnCell = (value: string) => value.replace(/^="?|"$/g, "");
