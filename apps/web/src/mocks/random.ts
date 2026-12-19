/**
 * Seeded random demo data (customers, orders, searches): the same seed gives the same shop.
 * A few dozen lines, because this ships to the browser (mocks/browser.ts) and a fake-data
 * library would be several hundred kilobytes.
 */
const FIRST_NAMES =
  "Anna Ben Clara David Elif Felix Greta Hannes Ida Jonas Katrin Leon Marie Nils Olivia Paul Ronja Simon Theresa Yusuf".split(
    " ",
  );
const LAST_NAMES =
  "Albrecht Becker Conrad Demir Engel Fischer Graf Hoffmann Jansen Keller Lange Maurer Neumann Otto Peters Richter Schuster Thiele Vogel Winter".split(
    " ",
  );
const STREETS = [
  "Lindenweg",
  "Gartenstraße",
  "Bahnhofstraße",
  "Am Markt",
  "Schillerstraße",
  "Rosenweg",
];
const CITIES = ["Aachen", "Berlin", "Bremen", "Dresden", "Hamburg", "Köln", "Leipzig", "München"];

export function createRandom(seed: number) {
  let state = seed >>> 0;
  /** 0 ≤ n < 1 (mulberry32). */
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(list: readonly T[]): T => {
    const item = list[int(0, list.length - 1)];
    if (item === undefined) throw new Error("Nothing to pick from");
    return item;
  };
  return {
    next,
    int,
    pick,
    float: (min: number, max: number) => min + next() * (max - min),
    chance: (probability: number) => next() < probability,
    /** Between `min` and `max` different items. */
    some<T>(list: readonly T[], min: number, max: number): T[] {
      const rest = [...list];
      const count = Math.min(int(min, max), rest.length);
      return Array.from({ length: count }, () => rest.splice(int(0, rest.length - 1), 1)).flat();
    },
    digits: (length: number) => Array.from({ length }, () => int(0, 9)).join(""),
    firstName: () => pick(FIRST_NAMES),
    lastName: () => pick(LAST_NAMES),
    street: () => `${pick(STREETS)} ${int(1, 120)}`,
    city: () => pick(CITIES),
    daysAgo: (max: number) => new Date(Date.now() - next() * max * 86_400_000),
  };
}
