import base from "@shelfwise/config/prettier";

/** @type {import("prettier").Config} */
export default {
  ...base,
  // Tailwind v4 reads its theme from CSS, so the class sorter needs the stylesheet.
  tailwindStylesheet: "./apps/web/src/app/globals.css",
};
