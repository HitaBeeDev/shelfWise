import { AGE_RANGES } from "@shelfwise/shared";

import type { MessageKey } from "@/i18n/messages/messages.types";

import type { Option } from "./FilterPanel.types";
import { since } from "./since";
import { stars } from "./stars";

export const FORMAT: Option[] = [
  { label: "filter.anyFormat", params: { format: undefined } },
  { label: "format.PAPERBACK.label", params: { format: "PAPERBACK" } },
  { label: "format.HARDCOVER.label", params: { format: "HARDCOVER" } },
];

export const LANGUAGE: Option[] = [
  { label: "filter.anyLanguage", params: { language: undefined } },
  { label: "filter.lang.en", params: { language: "en" } },
  { label: "filter.lang.de", params: { language: "de" } },
];

export const LENGTH: Option[] = [
  { label: "filter.anyLength", params: { pagesMin: undefined, pagesMax: undefined } },
  { label: "filter.short", params: { pagesMin: undefined, pagesMax: "199" } },
  { label: "filter.medium", params: { pagesMin: "200", pagesMax: "400" } },
  { label: "filter.long", params: { pagesMin: "401", pagesMax: undefined } },
];

export const PUBLISHED: Option[] = [
  { label: "filter.anyYear", params: { after: undefined } },
  since("2020"),
  since("2010"),
  since("2000"),
];

export const AGE: Option[] = [
  { label: "filter.anyAge", params: { age: undefined } },
  ...Object.keys(AGE_RANGES).map((age) => ({ label: `age.${age}` as MessageKey, params: { age } })),
];

export const EDITION: Option[] = [
  { label: "filter.anyEdition", params: { edition: undefined } },
  { label: "filter.signed", params: { edition: "signed" } },
  { label: "filter.special", params: { edition: "special" } },
];

export const RATING: Option[] = [
  { label: "filter.anyRating", params: { rating: undefined } },
  stars("4"),
  stars("3"),
];
