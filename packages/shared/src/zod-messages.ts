import type { z } from "zod";

/**
 * Plain-English defaults for every shared schema, instead of Zod's developer messages
 * ("Too small: expected string to have >=1 characters"). A message written on a schema
 * (`.min(1, "…")`) still wins. Both apps install it with
 * `z.config({ customError: plainErrorMessages })`: the browser for its forms, the API for
 * the 400 it answers, so a field gets the same message whichever side caught it.
 */
export const plainErrorMessages: z.core.$ZodErrorMap = (issue) => {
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
      if (issue.format === "email") return "Enter an email address like name@example.com.";
      if (issue.format === "url") return "Enter a valid web address.";
      return "Please check the format.";
    case "invalid_value":
      return "Choose one of the options.";
    default:
      return undefined; // fall back to Zod's message
  }
};
