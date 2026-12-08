/**
 * Curated, not extracted from the images. Rest fields take ink text (13–14:1); deep fields
 * take paper (7.5–12.5:1) or lime (6.4–10.7:1).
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

const CATALOG: ToneName[] = ["jade", "rose", "parchment", "lavender", "steel", "olive"];

/**
 * Picked steadily from the book's id, so a book keeps its colour through filters, sorts
 * and visits.
 */
export function toneForBook(id: string): Tone {
  return TONES[tonePreferences(id)[0]!];
}

/** Parchment and olive: both read as beige side by side. */
const WARM = new Set<ToneName>(["parchment", "olive"]);

function tonePreferences(id: string): ToneName[] {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const first = hash % CATALOG.length;
  const step = [1, 5][(hash >>> 8) % 2]!; // coprime with 6: every field once
  return CATALOG.map((_, i) => CATALOG[(first + i * step) % CATALOG.length]!);
}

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
