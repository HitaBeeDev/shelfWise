import { FACET_VISIBLE } from "./FacetPicker.constants";
import { FacetOption } from "./FacetPicker.types";

/**
 * Matches the start of any word, ignoring case and accents.
 */
export function visibleFacetOptions(
  options: FacetOption[],
  typed: string,
  limit = FACET_VISIBLE,
): FacetOption[] {
  const fold = (text: string) =>
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const query = fold(typed.trim());
  if (!query) return [...options].sort((a, b) => b.count - a.count).slice(0, limit);
  return options
    .filter((o) => {
      const label = fold(o.label);
      // "le guin" finds "Ursula K. Le Guin"; "guin" too.
      return (
        label.startsWith(query) ||
        label.split(/[\s\-.,&']+/).some((w) => w.startsWith(query)) ||
        label.includes(` ${query}`)
      );
    })
    .slice(0, limit);
}
