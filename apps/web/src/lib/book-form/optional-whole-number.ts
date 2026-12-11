import { z } from "zod";

/** Empty → null; otherwise a whole number in range (weights, ages). */
export const optionalWholeNumber = (min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s.]/g, ""))
    .pipe(
      z.union([
        z.literal("").transform(() => null),
        z
          .string()
          .regex(/^\d+$/, "Enter a whole number.")
          .transform(Number)
          .pipe(z.number().int().min(min).max(max)),
      ]),
    );
