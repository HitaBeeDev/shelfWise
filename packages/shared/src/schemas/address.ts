import { z } from "zod";

export const addressSchema = z.object({
  fullName: z.string().trim().min(1).max(100),
  line1: z.string().trim().min(1).max(100),
  line2: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().min(1).max(12),
  city: z.string().trim().min(1).max(100),
  /** ISO 3166-1 alpha-2. Only the countries we ship to (see SHIPPING_COUNTRIES). */
  country: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.enum(["DE", "AT", "CH"], { error: "We ship to Germany, Austria and Switzerland." }))
    .default("DE"),
});
export type Address = z.infer<typeof addressSchema>;

/** Two addresses that would print the same (case and spacing aside, empty line 2 = none). */
export function sameAddress(a: Address, b: Address): boolean {
  const norm = (x: Address) =>
    [x.fullName, x.line1, x.line2 ?? "", x.postalCode, x.city, x.country]
      .map((v) => v.trim().replace(/\s+/g, " ").toLowerCase())
      .join("\n");
  return norm(a) === norm(b);
}
