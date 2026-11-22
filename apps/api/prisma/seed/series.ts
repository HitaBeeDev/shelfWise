/**
 * Book series in the catalog (CHECKLIST 25.2, "next in a series you own"), checked by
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
 * Reading order (CHECKLIST 25.5) is set only where it differs from publication order:
 * the Hunger Games prequels are set 64 and 24 years before the first book, and The
 * Magician's Nephew tells Narnia's beginning.
 */
export interface SeriesSeed {
  slug: string;
  name: string;
  /**
   * A volume has a `position` (and a `reading` place when the story's order differs, on
   * every volume of that series); a box set has `covers`, the numbers it holds; a
   * companion book has neither (CHECKLIST 25.5).
   */
  works: { key: string; position?: number; reading?: number; covers?: number[] }[];
}

export const SERIES: SeriesSeed[] = [
  {
    slug: "harry-potter",
    name: "Harry Potter",
    works: [
      { key: "OL82563W", position: 1 }, // Philosopher's Stone
      { key: "OL82536W", position: 3 }, // Prisoner of Azkaban
      { key: "OL82560W", position: 4 }, // Goblet of Fire
    ],
  },
  {
    slug: "percy-jackson-and-the-olympians",
    name: "Percy Jackson and the Olympians",
    works: [
      { key: "OL492658W", position: 1 }, // The Lightning Thief
      { key: "OL492646W", position: 2 }, // The Sea of Monsters
      { key: "OL492647W", position: 3 }, // The Titan's Curse
      { key: "OL492640W", position: 4 }, // The Battle of the Labyrinth
    ],
  },
  {
    slug: "the-heroes-of-olympus",
    name: "The Heroes of Olympus",
    works: [
      { key: "OL15401200W", position: 1 }, // The Lost Hero
      { key: "OL16664287W", position: 3 }, // The Mark of Athena
      { key: "OL16807730W", position: 4 }, // The House of Hades
      { key: "OL17059943W", position: 5 }, // The Blood of Olympus
    ],
  },
  {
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
  },
  {
    slug: "the-lord-of-the-rings",
    name: "The Lord of the Rings",
    works: [
      { key: "OL27513W", position: 1 }, // The Fellowship of the Ring
      { key: "OL27455W", position: 3 }, // The Return of the King
    ],
  },
  {
    slug: "throne-of-glass",
    name: "Throne of Glass",
    works: [
      { key: "OL16607146W", position: 1 }, // Throne of Glass
      { key: "OL16809980W", position: 2 }, // Crown of Midnight
      { key: "OL17367560W", position: 3 }, // Heir of Fire
    ],
  },
  {
    slug: "a-court-of-thorns-and-roses",
    name: "A Court of Thorns and Roses",
    works: [
      { key: "OL17352669W", position: 1 }, // A Court of Thorns and Roses
      { key: "OL17860744W", position: 2 }, // A Court of Mist and Fury
    ],
  },
  {
    slug: "robert-langdon",
    name: "Robert Langdon",
    works: [
      { key: "OL76833W", position: 1 }, // Angels & Demons
      { key: "OL76837W", position: 2 }, // The Da Vinci Code
      { key: "OL14873315W", position: 3 }, // The Lost Symbol
      { key: "OL16804289W", position: 4 }, // Inferno
    ],
  },
  {
    slug: "sherlock-holmes",
    name: "Sherlock Holmes",
    works: [
      { key: "OL262496W", position: 1 }, // A Study in Scarlet
      { key: "OL262426W", position: 9 }, // The Case-Book of Sherlock Holmes
    ],
  },
  {
    slug: "a-good-girls-guide-to-murder",
    name: "A Good Girl's Guide to Murder",
    works: [
      { key: "OL20646061W", position: 1 }, // A Good Girl's Guide to Murder
      { key: "OL21084352W", position: 2 }, // Good Girl, Bad Blood
      { key: "OL24236112W", position: 3 }, // As Good As Dead
    ],
  },
  {
    slug: "six-of-crows",
    name: "Six of Crows",
    works: [
      { key: "OL17332479W", position: 1 }, // Six of Crows
      { key: "OL17597665W", position: 2 }, // Crooked Kingdom
    ],
  },
  {
    slug: "the-housemaid",
    name: "The Housemaid",
    works: [
      { key: "OL27729743W", position: 1 }, // The Housemaid
      { key: "OL34113490W", position: 2 }, // The Housemaid's Secret
    ],
  },
  {
    slug: "the-vampire-diaries",
    name: "The Vampire Diaries",
    works: [
      { key: "OL277730W", position: 1 }, // The Awakening
      { key: "OL4444210W", position: 4 }, // Dark Reunion
    ],
  },
  {
    slug: "shatter-me",
    name: "Shatter Me",
    works: [
      { key: "OL16014245W", position: 1 }, // Shatter Me
      { key: "OL19963111W", position: 2 }, // Unravel Me
    ],
  },
  {
    slug: "ready-player-one",
    name: "Ready Player One",
    works: [
      { key: "OL15936512W", position: 1 }, // Ready Player One
      { key: "OL20907281W", position: 2 }, // Ready Player Two
    ],
  },
  {
    slug: "hannibal-lecter",
    name: "Hannibal Lecter",
    works: [
      { key: "OL23480W", position: 1 }, // Red Dragon
      { key: "OL23481W", position: 2 }, // The Silence of the Lambs
    ],
  },
  {
    slug: "fifty-shades",
    name: "Fifty Shades",
    works: [
      { key: "OL16336633W", position: 1 }, // Fifty Shades of Grey
      { key: "OL16550681W", position: 2 }, // Fifty Shades Darker
    ],
  },
  {
    slug: "the-chronicles-of-narnia",
    name: "The Chronicles of Narnia",
    works: [
      { key: "OL71037W", position: 1, reading: 2 }, // The Lion, the Witch and the Wardrobe
      { key: "OL71042W", position: 6, reading: 1 }, // The Magician's Nephew
    ],
  },
  {
    slug: "made",
    name: "Made",
    works: [
      { key: "OL24314065W", position: 1 }, // The Sweetest Oblivion
      { key: "OL24847149W", position: 2 }, // The Maddest Obsession
    ],
  },
  {
    slug: "cat-and-mouse",
    name: "Cat and Mouse",
    works: [
      { key: "OL27310398W", position: 1 }, // Haunting Adeline
      { key: "OL27297240W", position: 2 }, // Hunting Adeline
    ],
  },
  {
    slug: "the-giver-quartet",
    name: "The Giver Quartet",
    works: [
      { key: "OL1846076W", position: 1 }, // The Giver
      { key: "OL1846069W", position: 2 }, // Gathering Blue
    ],
  },
  {
    slug: "the-theoretical-minimum",
    name: "The Theoretical Minimum",
    works: [
      { key: "OL17800180W", position: 1 }, // Classical Mechanics
      { key: "OL19333423W", position: 2 }, // Quantum Mechanics
    ],
  },
];
