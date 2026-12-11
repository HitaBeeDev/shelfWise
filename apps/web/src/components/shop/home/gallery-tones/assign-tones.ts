import { TONES } from "./gallery-tones.constants";
import { Tone, ToneName } from "./gallery-tones.types";

export const BY_GENRE: Record<string, ToneName[]> = {
  historical: ["midnight", "parchment", "steel"],
  mystery: ["jade", "steel", "midnight"],
  thriller: ["steel", "midnight", "jade"],
  biography: ["clay", "olive", "parchment"],
  literary: ["lavender", "parchment", "rose"],
  classics: ["parchment", "olive", "midnight"],
  fantasy: ["jade", "lavender", "midnight"],
  "science-fiction": ["steel", "midnight", "jade"],
  science: ["olive", "steel", "parchment"],
  romance: ["rose", "clay", "lavender"],
};

export const ALL = Object.keys(TONES) as ToneName[];

/**
 * Never repeated in the row.
 */
export function assignTones(genres: string[]): Tone[] {
  const used = new Set<ToneName>();
  return genres.map((genre) => {
    const name = [...(BY_GENRE[genre] ?? []), ...ALL].find((n) => !used.has(n)) ?? ALL[0]!;
    used.add(name);
    return TONES[name];
  });
}
