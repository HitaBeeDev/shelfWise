import type { ReviewTemplate } from "./review-template.ts";

export const GENERAL_DE_REVIEWS: readonly ReviewTemplate[] = [
  {
    group: "nonfiction",
    language: "de",
    rating: 5,
    body: "Verständlich geschrieben und gut recherchiert. Sehr empfehlenswert.",
  },
  {
    group: "nonfiction",
    language: "de",
    rating: 3,
    body: "Interessantes Thema, stellenweise aber etwas trocken.",
  },
  {
    group: "any",
    language: "de",
    rating: 4,
    body: "Schnell geliefert, gut verpackt und ein schönes Buch. Gerne wieder.",
  },
  {
    group: "any",
    language: "de",
    rating: 2,
    body: "Leider nicht mein Fall, ich habe nach der Hälfte aufgehört.",
  },
];
