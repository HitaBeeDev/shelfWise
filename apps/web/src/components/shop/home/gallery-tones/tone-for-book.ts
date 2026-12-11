import { TONES } from "./gallery-tones.constants";
import { Tone } from "./gallery-tones.types";
import { tonePreferences } from "./tone-preferences";

/**
 * Picked steadily from the book's id, so a book keeps its colour through filters, sorts
 * and visits.
 */
export function toneForBook(id: string): Tone {
  return TONES[tonePreferences(id)[0]!];
}
