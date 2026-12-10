import type { Expected } from "./phrasings.fixture.js";

export const ENGLISH: [string, Expected][] = [
  ["under €15", { hard: { priceMaxCents: 1499 }, text: "" }],
  ["fantasy under 15€", { hard: { priceMaxCents: 1499, genre: "fantasy" }, text: "" }],
  ["thrillers 15€", { hard: { priceMaxCents: 1500, genre: "thriller" }, text: "" }],
  ["romance under €15,00", { hard: { priceMaxCents: 1499, genre: "romance" }, text: "" }],
  ["below 15 euros", { hard: { priceMaxCents: 1499 }, text: "" }],
  ["less than 15", { hard: { priceMaxCents: 1499 }, text: "" }],
  ["max. 9.99 EUR", { hard: { priceMaxCents: 999 }, text: "" }],
  ["between 10 and 20", { hard: { priceMinCents: 1000, priceMaxCents: 2000 }, text: "" }],
  ["over €20 hardcover", { hard: { priceMinCents: 2000, format: "HARDCOVER" }, text: "" }],
  ["cheap sci-fi", { hard: { priceMaxCents: 1200, genre: "science-fiction" }, text: "" }],
  ["under 200 pages", { hard: { pagesMax: 200 }, text: "" }],
  ["a quick read about grief", { short: true, text: "about grief" }],
  ["by Murakmi", { author: "Murakmi", text: "" }],
  [
    "novels by Haruki Murakami in English",
    { hard: { language: "en" }, author: "Haruki Murakami", text: "" },
  ],
  ["German books about the sea", { hard: { language: "de" }, text: "about the sea" }],
  ["published after 2015", { hard: { publishedYearMin: 2016 }, text: "" }],
  [
    "sci-fi from the 90s",
    {
      hard: { publishedYearMin: 1990, publishedYearMax: 1999, genre: "science-fiction" },
      text: "",
    },
  ],
  ["a paperback whodunit", { hard: { format: "PAPERBACK", genre: "mystery" }, text: "" }],
  ["historical fiction set in Rome", { hard: { genre: "historical" }, text: "set in Rome" }],
  ["a gift for my dad who loves sailing", { gift: true, text: "for my dad who loves sailing" }],
  ["similar to Dune", { like: "Dune", text: "" }],
  ["books for kids under 10", { text: "for kids under 10" }],
  ["short stories by Alice Munro", { author: "Alice Munro", text: "short stories" }],
  ["a quiet novel about grief and gardens", { text: "quiet novel about grief and gardens" }],
];
