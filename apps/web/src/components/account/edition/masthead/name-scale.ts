/**
 * Long names step down so the headline keeps its shape: the italic name is the
 * statement, but it should never push "HELLO," off its line or run past the column.
 */
export function nameScale(name: string): string {
  if (name.length > 18) return "text-[0.58em]";
  if (name.length > 11) return "text-[0.78em]";
  return "text-[1.06em]";
}
