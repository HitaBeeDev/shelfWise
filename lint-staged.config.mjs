/** ESLint 10 finds each package's own eslint.config from the file's directory. */
export default {
  "{apps,packages/shared}/**/*.{ts,tsx,js,mjs}": [
    "eslint --fix --max-warnings=0",
    "prettier --write",
  ],
  // The styling rule: globals.css holds only tokens and resets, no other global stylesheets.
  "apps/web/src/**/*.css": [() => "pnpm --filter @shelfwise/web check:styles", "prettier --write"],
  "*.{json,md,yaml,yml}": "prettier --write",
};
