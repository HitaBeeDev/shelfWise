/**
 * ★ The gallery's colour environments: an explicit, curated palette (not extracted from
 * the images). Each has a desaturated field for a panel at rest (ink text, 13–14:1) and a
 * deep field for the chosen panel (paper text, 7.5–12.5:1; lime 6.4–10.7:1).
 */
export const TONES = {
  midnight: { soft: "#dde1ea", deep: "#1f2a44" },
  parchment: { soft: "#ece2cb", deep: "#5a4626" },
  lavender: { soft: "#e4dfec", deep: "#3d3456" },
  jade: { soft: "#d6e6df", deep: "#1d4a40" },
  clay: { soft: "#efdace", deep: "#7a3a28" },
  olive: { soft: "#e2e4d1", deep: "#3d4527" },
  rose: { soft: "#f0dcdc", deep: "#6b2d39" },
  steel: { soft: "#d9e2e9", deep: "#1e3a4e" },
} as const;

export type ToneName = keyof typeof TONES;
export type Tone = (typeof TONES)[ToneName];

/** Which environments suit a genre, best first. */
const BY_GENRE: Record<string, ToneName[]> = {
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

const ALL = Object.keys(TONES) as ToneName[];

/**
 * One environment per panel, suited to its genre and never repeated in the row: a book
 * takes its genre's first unused choice, else the first unused environment.
 */
export function assignTones(genres: string[]): Tone[] {
  const used = new Set<ToneName>();
  return genres.map((genre) => {
    const name = [...(BY_GENRE[genre] ?? []), ...ALL].find((n) => !used.has(n)) ?? ALL[0]!;
    used.add(name);
    return TONES[name];
  });
}
