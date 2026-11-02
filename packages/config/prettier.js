import * as tailwind from "prettier-plugin-tailwindcss";

/** @type {import("prettier").Config} */
export default {
  printWidth: 100,
  trailingComma: "all",
  plugins: [tailwind],
  // Also sort classes inside these helpers.
  tailwindFunctions: ["cn", "clsx"],
};
