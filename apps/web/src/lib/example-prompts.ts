/**
 * The demo queries: they show what smart search understands. Three per book language
 * (EN / DE). Each is in search-eval/queries.json word for word (scripts/search-eval.test.ts
 * reads this file), so the demos are measured, not hoped for. A plain module, so both the
 * server (the hero runs them) and the browser (the chips) can import it.
 */
export const EXAMPLE_PROMPTS = [
  { q: "a cozy mystery set in winter under €15", lang: "en" },
  { q: "a short book for a train ride", lang: "en" },
  { q: "something like The Hobbit but for adults", lang: "en" },
  { q: "ein spannender Krimi unter 12 Euro", lang: "de" },
  { q: "Bücher wie Der Name der Rose", lang: "de" },
  { q: "griechische Mythen neu erzählt für Erwachsene", lang: "de" },
] as const;

/** Short labels for the prompts, as offered in the hero's search ("Try a search"). */
export const EXAMPLE_LABELS: Record<string, string> = {
  "a cozy mystery set in winter under €15": "Cozy winter mysteries under €15",
  "a short book for a train ride": "Short reads for a train ride",
  "something like The Hobbit but for adults": "Like The Hobbit, for adults",
  "ein spannender Krimi unter 12 Euro": "Spannende Krimis unter 12 €",
  "Bücher wie Der Name der Rose": "Wie „Der Name der Rose“",
  "griechische Mythen neu erzählt für Erwachsene": "Griechische Mythen, neu erzählt",
};
