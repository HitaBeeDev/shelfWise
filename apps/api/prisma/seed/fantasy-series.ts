import type { SeriesSeed } from "./series-entry.ts";

export const harryPotter = {
  slug: "harry-potter",
  name: "Harry Potter",
  works: [
    { key: "OL82563W", position: 1 }, // Philosopher's Stone
    { key: "OL82536W", position: 3 }, // Prisoner of Azkaban
    { key: "OL82560W", position: 4 }, // Goblet of Fire
  ],
} satisfies SeriesSeed;

export const percyJacksonAndTheOlympians = {
  slug: "percy-jackson-and-the-olympians",
  name: "Percy Jackson and the Olympians",
  works: [
    { key: "OL492658W", position: 1 }, // The Lightning Thief
    { key: "OL492646W", position: 2 }, // The Sea of Monsters
    { key: "OL492647W", position: 3 }, // The Titan's Curse
    { key: "OL492640W", position: 4 }, // The Battle of the Labyrinth
  ],
} satisfies SeriesSeed;

export const theHeroesOfOlympus = {
  slug: "the-heroes-of-olympus",
  name: "The Heroes of Olympus",
  works: [
    { key: "OL15401200W", position: 1 }, // The Lost Hero
    { key: "OL16664287W", position: 3 }, // The Mark of Athena
    { key: "OL16807730W", position: 4 }, // The House of Hades
    { key: "OL17059943W", position: 5 }, // The Blood of Olympus
  ],
} satisfies SeriesSeed;

export const theLordOfTheRings = {
  slug: "the-lord-of-the-rings",
  name: "The Lord of the Rings",
  works: [
    { key: "OL27513W", position: 1 }, // The Fellowship of the Ring
    { key: "OL27455W", position: 3 }, // The Return of the King
  ],
} satisfies SeriesSeed;

export const throneOfGlass = {
  slug: "throne-of-glass",
  name: "Throne of Glass",
  works: [
    { key: "OL16607146W", position: 1 }, // Throne of Glass
    { key: "OL16809980W", position: 2 }, // Crown of Midnight
    { key: "OL17367560W", position: 3 }, // Heir of Fire
  ],
} satisfies SeriesSeed;

export const aCourtOfThornsAndRoses = {
  slug: "a-court-of-thorns-and-roses",
  name: "A Court of Thorns and Roses",
  works: [
    { key: "OL17352669W", position: 1 }, // A Court of Thorns and Roses
    { key: "OL17860744W", position: 2 }, // A Court of Mist and Fury
  ],
} satisfies SeriesSeed;

export const sixOfCrows = {
  slug: "six-of-crows",
  name: "Six of Crows",
  works: [
    { key: "OL17332479W", position: 1 }, // Six of Crows
    { key: "OL17597665W", position: 2 }, // Crooked Kingdom
  ],
} satisfies SeriesSeed;

export const theVampireDiaries = {
  slug: "the-vampire-diaries",
  name: "The Vampire Diaries",
  works: [
    { key: "OL277730W", position: 1 }, // The Awakening
    { key: "OL4444210W", position: 4 }, // Dark Reunion
  ],
} satisfies SeriesSeed;

export const theChroniclesOfNarnia = {
  slug: "the-chronicles-of-narnia",
  name: "The Chronicles of Narnia",
  works: [
    { key: "OL71037W", position: 1, reading: 2 }, // The Lion, the Witch and the Wardrobe
    { key: "OL71042W", position: 6, reading: 1 }, // The Magician's Nephew
  ],
} satisfies SeriesSeed;
