import { deHomeSections } from "./de/home-sections";
import { deSearchBox } from "./de/search-box";
import { deSiteChrome } from "./de/site-chrome";
import type { Messages } from "./messages.types";

/** German. Must define every key of en.ts (TypeScript checks it). Du-form throughout. */
export const de: Messages = {
  ...deSiteChrome,
  ...deSearchBox,
  ...deHomeSections,
};
