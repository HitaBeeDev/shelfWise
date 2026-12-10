import type { ReviewTemplate } from "./review-template.ts";

export const GENERAL_EN_REVIEWS: readonly ReviewTemplate[] = [
  {
    group: "nonfiction",
    language: "en",
    rating: 5,
    body: "Clear, well researched and never dry. I learned something on almost every page.",
  },
  {
    group: "nonfiction",
    language: "en",
    rating: 4,
    body: "Very readable for a book this full of facts. A few chapters repeat themselves, but it's worth it.",
  },
  {
    group: "nonfiction",
    language: "en",
    rating: 3,
    body: "Interesting subject, but it could have been a hundred pages shorter.",
  },
  {
    group: "any",
    language: "en",
    rating: 5,
    body: "Bought it as a gift, ended up reading it first. No regrets.",
  },
  {
    group: "any",
    language: "en",
    rating: 4,
    body: "Solid read. Arrived quickly and well packed, too.",
  },
  {
    group: "any",
    language: "en",
    rating: 2,
    body: "Not for me, I'm afraid. I can see why others love it, but I struggled to finish.",
  },
];
