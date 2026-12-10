import { FICTION_DE_REVIEWS } from "./review-fiction-de.ts";
import { FICTION_EN_REVIEWS } from "./review-fiction-en.ts";
import { GENERAL_DE_REVIEWS } from "./review-general-de.ts";
import { GENERAL_EN_REVIEWS } from "./review-general-en.ts";
import { LITERARY_DE_REVIEWS } from "./review-literary-de.ts";
import { LITERARY_EN_REVIEWS } from "./review-literary-en.ts";
import type { ReviewTemplate } from "./review-template.ts";

export const REVIEW_TEMPLATES: readonly ReviewTemplate[] = [
  ...FICTION_EN_REVIEWS,
  ...LITERARY_EN_REVIEWS,
  ...GENERAL_EN_REVIEWS,
  ...FICTION_DE_REVIEWS,
  ...LITERARY_DE_REVIEWS,
  ...GENERAL_DE_REVIEWS,
];
