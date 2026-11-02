import { z } from "zod";

/**
 * Plain-English defaults for every shared schema in the browser, instead of Zod's
 * developer messages ("Too small: expected string to have >=1 characters"). A message
 * written on a schema (`.min(1, "…")`) still wins. Imported once by `lib/forms.ts`.
 */
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case "invalid_type":
        return issue.input === undefined || issue.input === null || issue.input === ""
          ? "This field is required."
          : "Please check this value.";
      case "too_small":
        if (issue.origin === "string") {
          return issue.minimum === 1
            ? "This field is required."
            : `Use at least ${String(issue.minimum)} characters.`;
        }
        if (issue.origin === "array" || issue.origin === "set") {
          return `Choose at least ${String(issue.minimum)}.`;
        }
        return `Must be at least ${String(issue.minimum)}.`;
      case "too_big":
        if (issue.origin === "string") return `Use at most ${String(issue.maximum)} characters.`;
        return `Must be at most ${String(issue.maximum)}.`;
      case "invalid_format":
        if (issue.format === "email") return "Enter a valid email address.";
        if (issue.format === "url") return "Enter a valid web address.";
        return "Please check the format.";
      case "invalid_value":
        return "Choose one of the options.";
      default:
        return undefined; // fall back to Zod's message
    }
  },
});
