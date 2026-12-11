import { z } from "zod";

import { required } from "./required";

/** "1 234" / "1234" → 1234; empty or not a whole number is an error. */
export const wholeNumber = (min: number, max: number) =>
  required()
    .transform((v) => v.replace(/[\s.]/g, ""))
    .pipe(
      z
        .string()
        .regex(/^\d+$/, "Enter a whole number.")
        .transform(Number)
        .pipe(z.number().int().min(min).max(max)),
    );
