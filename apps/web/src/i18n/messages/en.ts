import { enHomeSections } from "./en/home-sections";
import { enSearchBox } from "./en/search-box";
import { enSiteChrome } from "./en/site-chrome";

/**
 * English, the source of truth: every key used anywhere is defined here first, and the
 * German dictionary (de.ts) must define the same keys (TypeScript enforces it).
 * Keys are grouped by where they appear. `{name}` marks a value filled in at runtime.
 */
export const en = {
  ...enSiteChrome,
  ...enSearchBox,
  ...enHomeSections,
} as const;
