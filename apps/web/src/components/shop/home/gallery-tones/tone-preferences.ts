import { ToneName } from "./gallery-tones.types";

export const CATALOG: ToneName[] = ["jade", "rose", "parchment", "lavender", "steel", "olive"];

export function tonePreferences(id: string): ToneName[] {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const first = hash % CATALOG.length;
  const step = [1, 5][(hash >>> 8) % 2]!; // coprime with 6: every field once
  return CATALOG.map((_, i) => CATALOG[(first + i * step) % CATALOG.length]!);
}
