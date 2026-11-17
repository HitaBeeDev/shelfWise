/** For `ILIKE`: `%`, `_` and `\` typed in a search box match themselves, not "anything". */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}
