import { defineConfig } from "eslint/config";
import globals from "globals";

import base from "./base.js";

/** Base + Node and Vitest globals for the NestJS API. */
export default defineConfig([
  ...base,
  {
    languageOptions: {
      globals: { ...globals.node, ...globals.vitest },
    },
  },
]);
