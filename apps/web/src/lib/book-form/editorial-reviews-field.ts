import { z } from "zod";

export const editorialReviewsField = z
  .array(
    z.object({
      quote: z
        .string()
        .trim()
        .min(1, "Enter the quote, or remove this review.")
        .max(400, "Keep the quote under 400 characters."),
      source: z
        .string()
        .trim()
        .min(1, "Name where it's from, e.g. Die Zeit.")
        .max(120, "Keep the source under 120 characters."),
      url: z.union([
        z.literal(""),
        z
          .url({ protocol: /^https?$/, error: "Enter a full link starting with https://." })
          .max(500),
      ]),
    }),
  )
  .max(6, "Six quotes at most.");
