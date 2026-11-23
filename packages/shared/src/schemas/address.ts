import { z } from "zod";

/** ISO 3166-1 alpha-2. Only the countries we ship to (see SHIPPING_COUNTRIES). */
export const countrySchema = z
  .string()
  .trim()
  .toUpperCase()
  .pipe(z.enum(["DE", "AT", "CH"], { error: "We ship to Germany, Austria and Switzerland." }));

export const addressSchema = z.object({
  fullName: z.string().trim().min(1).max(100),
  line1: z.string().trim().min(1).max(100),
  line2: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().min(1).max(12),
  city: z.string().trim().min(1).max(100),
  country: countrySchema.default("DE"),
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

/* ── Saved addresses (CHECKLIST 25.7) ──────────────────────────────────── */

export const SAVED_ADDRESSES_MAX = 10;
export const ADDRESS_LABEL_MAX = 40;

const labelSchema = z
  .string()
  .trim()
  .max(ADDRESS_LABEL_MAX, `Keep the label under ${ADDRESS_LABEL_MAX} characters`);

/**
 * ★ An address kept on the account, to pick at checkout (shipping or billing). The first
 * one is the default; there's always exactly one default while any exist.
 */
export const savedAddressSchema = addressSchema.extend({
  id: z.string().min(1),
  /** The reader's name for it ("Home", "Office"); null when none. */
  label: z.string().nullable(),
  isDefault: z.boolean(),
});
export type SavedAddress = z.infer<typeof savedAddressSchema>;

/** `GET /account/addresses`: the default first, then the newest. */
export const savedAddressesSchema = z.object({ addresses: z.array(savedAddressSchema) });
export type SavedAddresses = z.infer<typeof savedAddressesSchema>;

/**
 * `POST /account/addresses`. An address the account already has (as `sameAddress` sees
 * it) isn't added twice: the saved one comes back, with this label if it had none.
 * `isDefault: true` makes it the default.
 */
export const savedAddressInputSchema = addressSchema.extend({
  label: labelSchema.optional(),
  isDefault: z.boolean().optional(),
});
export type SavedAddressInput = z.infer<typeof savedAddressInputSchema>;

/** `PATCH /account/addresses/:id`: any fields; "" label = none; `isDefault: true` only. */
export const savedAddressUpdateSchema = addressSchema
  .omit({ country: true })
  .partial()
  .extend({
    // Without the default: a change that doesn't mention the country keeps it.
    country: countrySchema.optional(),
    label: labelSchema.optional(),
    isDefault: z.literal(true).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to change");
export type SavedAddressUpdate = z.infer<typeof savedAddressUpdateSchema>;
