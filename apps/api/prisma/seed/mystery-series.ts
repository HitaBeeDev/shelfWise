import type { SeriesSeed } from "./series-entry.ts";

export const robertLangdon = {
  slug: "robert-langdon",
  name: "Robert Langdon",
  works: [
    { key: "OL76833W", position: 1 }, // Angels & Demons
    { key: "OL76837W", position: 2 }, // The Da Vinci Code
    { key: "OL14873315W", position: 3 }, // The Lost Symbol
    { key: "OL16804289W", position: 4 }, // Inferno
  ],
} satisfies SeriesSeed;

export const sherlockHolmes = {
  slug: "sherlock-holmes",
  name: "Sherlock Holmes",
  works: [
    { key: "OL262496W", position: 1 }, // A Study in Scarlet
    { key: "OL262426W", position: 9 }, // The Case-Book of Sherlock Holmes
  ],
} satisfies SeriesSeed;

export const aGoodGirlsGuideToMurder = {
  slug: "a-good-girls-guide-to-murder",
  name: "A Good Girl's Guide to Murder",
  works: [
    { key: "OL20646061W", position: 1 }, // A Good Girl's Guide to Murder
    { key: "OL21084352W", position: 2 }, // Good Girl, Bad Blood
    { key: "OL24236112W", position: 3 }, // As Good As Dead
  ],
} satisfies SeriesSeed;

export const theHousemaid = {
  slug: "the-housemaid",
  name: "The Housemaid",
  works: [
    { key: "OL27729743W", position: 1 }, // The Housemaid
    { key: "OL34113490W", position: 2 }, // The Housemaid's Secret
  ],
} satisfies SeriesSeed;

export const hannibalLecter = {
  slug: "hannibal-lecter",
  name: "Hannibal Lecter",
  works: [
    { key: "OL23480W", position: 1 }, // Red Dragon
    { key: "OL23481W", position: 2 }, // The Silence of the Lambs
  ],
} satisfies SeriesSeed;

export const catAndMouse = {
  slug: "cat-and-mouse",
  name: "Cat and Mouse",
  works: [
    { key: "OL27310398W", position: 1 }, // Haunting Adeline
    { key: "OL27297240W", position: 2 }, // Hunting Adeline
  ],
} satisfies SeriesSeed;
