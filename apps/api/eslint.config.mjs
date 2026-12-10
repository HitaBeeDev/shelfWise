import nest from "@shelfwise/config/eslint/nest";
import { defineConfig } from "eslint/config";

export default defineConfig([
  ...nest,
  // Backend files stay small enough to read in one sitting. Blank lines and comments count.
  {
    files: ["**/*.{ts,tsx,mts,js,mjs}"],
    ignores: ["src/generated/**", "prisma/migrations/**"],
    rules: {
      "max-lines": ["error", { max: 99, skipBlankLines: false, skipComments: false }],
    },
  },
]);
