import { TONES } from "./gallery-tones.constants";
import { Tone, ToneName } from "./gallery-tones.types";
import { tonePreferences } from "./tone-preferences";

/** Parchment and olive: both read as beige side by side. */
export const WARM = new Set<ToneName>(["parchment", "olive"]);

/**
 * Neighbours never share a field or both get beige. Deterministic: a book only changes
 * field when its neighbour does.
 */
export function tonesForBooks(ids: readonly string[]): Tone[] {
  let previous: ToneName | null = null;
  return ids.map((id) => {
    const prefs = tonePreferences(id);
    const name =
      prefs.find((n) => n !== previous && !(previous && WARM.has(n) && WARM.has(previous))) ??
      prefs[0]!;
    previous = name;
    return TONES[name];
  });
}
