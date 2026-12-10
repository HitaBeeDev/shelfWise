import { fakerDE as faker } from "@faker-js/faker";
import type { BookSeed } from "@shelfwise/shared";

import type { ReviewGroup, ReviewTemplate } from "./review-template.ts";
import { REVIEW_TEMPLATES } from "./review-templates.ts";

const GROUP_OF: Record<string, ReviewGroup> = {
  mystery: "page-turner",
  thriller: "page-turner",
  fantasy: "speculative",
  "science-fiction": "speculative",
  romance: "romance",
  literary: "literary",
  historical: "literary",
  classics: "literary",
  history: "nonfiction",
  science: "nonfiction",
  biography: "nonfiction",
};

export function pickTemplate(book: BookSeed): ReviewTemplate {
  const group = GROUP_OF[book.genre] ?? "any";
  const fitting = REVIEW_TEMPLATES.filter(
    (t) => t.language === book.language && (t.group === group || t.group === "any"),
  );
  // Real reviews lean positive.
  return faker.helpers.weightedArrayElement(
    fitting.map((t) => ({ value: t, weight: { 5: 5, 4: 5, 3: 3, 2: 1, 1: 1 }[t.rating] })),
  );
}
