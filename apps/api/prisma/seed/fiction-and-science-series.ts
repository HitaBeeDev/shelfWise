import type { SeriesSeed } from "./series-entry.ts";

export const theHungerGames = {
  slug: "the-hunger-games",
  name: "The Hunger Games",
  works: [
    { key: "OL5735363W", position: 1, reading: 3 }, // The Hunger Games
    { key: "OL5735360W", position: 2, reading: 4 }, // Catching Fire
    { key: "OL14908941W", position: 3, reading: 5 }, // Mockingjay
    { key: "OL20716197W", position: 4, reading: 1 }, // The Ballad of Songbirds and Snakes
    { key: "OL43426400W", position: 5, reading: 2 }, // Sunrise on the Reaping
    { key: "OL15518787W", covers: [1, 2, 3] }, // Die Tribute von Panem – 3 Bände im Schuber
  ],
} satisfies SeriesSeed;

export const shatterMe = {
  slug: "shatter-me",
  name: "Shatter Me",
  works: [
    { key: "OL16014245W", position: 1 }, // Shatter Me
    { key: "OL19963111W", position: 2 }, // Unravel Me
  ],
} satisfies SeriesSeed;

export const readyPlayerOne = {
  slug: "ready-player-one",
  name: "Ready Player One",
  works: [
    { key: "OL15936512W", position: 1 }, // Ready Player One
    { key: "OL20907281W", position: 2 }, // Ready Player Two
  ],
} satisfies SeriesSeed;

export const fiftyShades = {
  slug: "fifty-shades",
  name: "Fifty Shades",
  works: [
    { key: "OL16336633W", position: 1 }, // Fifty Shades of Grey
    { key: "OL16550681W", position: 2 }, // Fifty Shades Darker
  ],
} satisfies SeriesSeed;

export const made = {
  slug: "made",
  name: "Made",
  works: [
    { key: "OL24314065W", position: 1 }, // The Sweetest Oblivion
    { key: "OL24847149W", position: 2 }, // The Maddest Obsession
  ],
} satisfies SeriesSeed;

export const theGiverQuartet = {
  slug: "the-giver-quartet",
  name: "The Giver Quartet",
  works: [
    { key: "OL1846076W", position: 1 }, // The Giver
    { key: "OL1846069W", position: 2 }, // Gathering Blue
  ],
} satisfies SeriesSeed;

export const theTheoreticalMinimum = {
  slug: "the-theoretical-minimum",
  name: "The Theoretical Minimum",
  works: [
    { key: "OL17800180W", position: 1 }, // Classical Mechanics
    { key: "OL19333423W", position: 2 }, // Quantum Mechanics
  ],
} satisfies SeriesSeed;
