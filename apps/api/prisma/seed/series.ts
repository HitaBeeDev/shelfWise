/**
 * Book series in the catalog ("next in a series you own"), checked by
 * hand. Open Library's `series:` subject tags are too sparse and too messy to use: most
 * series books have none, Twilight is tagged with a Portuguese series name, and the
 * work years are sometimes wrong (The Blood of Olympus says 2001), so they can't give
 * the order either (docs/DECISIONS.md D10).
 *
 * Works by Open Library work key, with their number in the series in **publication
 * order** (The Ballad of Songbirds and Snakes is Hunger Games 4, though it is set
 * first). Numbers have gaps where the shop doesn't carry a volume. A work missing from
 * the catalog is skipped. Only series with at least two works in the catalog are listed:
 * one book can't have a "next".
 *
 * Reading order is set only where it differs from publication order:
 * the Hunger Games prequels are set 64 and 24 years before the first book, and The
 * Magician's Nephew tells Narnia's beginning.
 */
import {
  aCourtOfThornsAndRoses,
  harryPotter,
  percyJacksonAndTheOlympians,
  sixOfCrows,
  theChroniclesOfNarnia,
  theHeroesOfOlympus,
  theLordOfTheRings,
  theVampireDiaries,
  throneOfGlass,
} from "./fantasy-series.ts";
import {
  fiftyShades,
  made,
  readyPlayerOne,
  shatterMe,
  theGiverQuartet,
  theHungerGames,
  theTheoreticalMinimum,
} from "./fiction-and-science-series.ts";
import {
  aGoodGirlsGuideToMurder,
  catAndMouse,
  hannibalLecter,
  robertLangdon,
  sherlockHolmes,
  theHousemaid,
} from "./mystery-series.ts";
import type { SeriesSeed } from "./series-entry.ts";

export const SERIES: SeriesSeed[] = [
  harryPotter,
  percyJacksonAndTheOlympians,
  theHeroesOfOlympus,
  theHungerGames,
  theLordOfTheRings,
  throneOfGlass,
  aCourtOfThornsAndRoses,
  robertLangdon,
  sherlockHolmes,
  aGoodGirlsGuideToMurder,
  sixOfCrows,
  theHousemaid,
  theVampireDiaries,
  shatterMe,
  readyPlayerOne,
  hannibalLecter,
  fiftyShades,
  theChroniclesOfNarnia,
  made,
  catAndMouse,
  theGiverQuartet,
  theTheoreticalMinimum,
];
