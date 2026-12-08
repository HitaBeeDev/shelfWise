import { z } from "zod";

/** ISO 3166-1 alpha-2, limited to SHIPPING_COUNTRIES. */
export const countrySchema = z
  .string()
  .trim()
  .toUpperCase()
  .pipe(
    z.enum(["DE", "AT", "CH"], {
      error: "Choose Germany, Austria or Switzerland: we only ship there",
    }),
  );

/**
 * As stored. The per-country postal code check lives in `deliverableAddressSchema`, so
 * orders keep whatever address they were placed with.
 */
export const addressSchema = z.object({
  fullName: z.string().trim().min(1, "Enter a first and last name").max(100),
  line1: z.string().trim().min(1, "Enter the street and house number").max(100),
  line2: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().min(1, "Enter the postal code").max(12),
  city: z.string().trim().min(1, "Enter the town or city").max(100),
  country: countrySchema.default("DE"),
});
export type Address = z.infer<typeof addressSchema>;

/** Equal when they would print the same, ignoring case and spacing. */
export function sameAddress(a: Address, b: Address): boolean {
  const norm = (x: Address) =>
    [x.fullName, x.line1, x.line2 ?? "", x.postalCode, x.city, x.country]
      .map((v) => v.trim().replace(/\s+/g, " ").toLowerCase())
      .join("\n");
  return norm(a) === norm(b);
}

// Saved addresses

export const SAVED_ADDRESSES_MAX = 10;
export const ADDRESS_LABEL_MAX = 40;

const labelSchema = z
  .string()
  .trim()
  .max(ADDRESS_LABEL_MAX, `Keep the label under ${ADDRESS_LABEL_MAX} characters`);

/** Exactly one is the default while any exist; the first one saved becomes it. */
export const savedAddressSchema = addressSchema.extend({
  id: z.string().min(1),
  label: z.string().nullable(),
  isDefault: z.boolean(),
});
export type SavedAddress = z.infer<typeof savedAddressSchema>;

/** Default first, then newest. */
export const savedAddressesSchema = z.object({ addresses: z.array(savedAddressSchema) });
export type SavedAddresses = z.infer<typeof savedAddressesSchema>;

/**
 * An address the account already has (per `sameAddress`) isn't added twice: the saved one
 * is returned, taking this label if it had none.
 */
export const savedAddressInputSchema = withPostalCodeCheck(
  addressSchema.extend({
    label: labelSchema.optional(),
    isDefault: z.boolean().optional(),
  }),
);
export type SavedAddressInput = z.infer<typeof savedAddressInputSchema>;

/** An empty label clears it; `isDefault` can only be set to true. */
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

// Postal code ↔ city

type Country = z.infer<typeof countrySchema>;

export const POSTAL_CODE_PATTERN: Record<Country, RegExp> = {
  DE: /^\d{5}$/,
  AT: /^\d{4}$/,
  CH: /^\d{4}$/,
};

export function postalCodeLooksValid(country: Country, postalCode: string): boolean {
  return POSTAL_CODE_PATTERN[country].test(postalCode.trim());
}

const POSTAL_CODE_DIGITS: Record<Country, number> = { DE: 5, AT: 4, CH: 4 };
const COUNTRY_NAME: Record<Country, string> = { DE: "Germany", AT: "Austria", CH: "Switzerland" };

export function postalCodeFormatMessage(country: Country): string {
  return `Postal code needs ${POSTAL_CODE_DIGITS[country]} digits for ${COUNTRY_NAME[country]}`;
}

const isCountry = (v: unknown): v is Country => v === "DE" || v === "AT" || v === "CH";

/**
 * Runs as soon as code and country are filled in, even while other fields still have
 * errors, so the message shows next to the field right away.
 */
function withPostalCodeCheck<T extends z.ZodType<Address>>(schema: T) {
  return schema.refine((a) => postalCodeLooksValid(a.country, a.postalCode), {
    path: ["postalCode"],
    when: ({ value }) => {
      const a = value as Partial<Record<keyof Address, unknown>> | undefined;
      return typeof a?.postalCode === "string" && a.postalCode !== "" && isCountry(a.country);
    },
    error: (issue) => postalCodeFormatMessage((issue.input as Address).country),
  });
}

/** For addresses people type in: checkout, address book, changing an order's address. */
export const deliverableAddressSchema = withPostalCodeCheck(addressSchema);

export const placesQuerySchema = z.object({
  country: countrySchema,
  postalCode: z.string().trim().max(12),
});
export type PlacesQuery = z.infer<typeof placesQuerySchema>;

/**
 * `known: false` means no answer (impossible code, or the lookup didn't respond), so
 * suggest nothing. `known: true` with no cities means the code doesn't exist there.
 */
export const placesSchema = z.object({
  known: z.boolean(),
  cities: z.array(z.string()),
});
export type Places = z.infer<typeof placesSchema>;

/**
 * "Muenchen" = "München" = "munchen", "Strasse" = "Straße".
 */
export function normalizeCity(city: string): string {
  return city
    .toLowerCase()
    .replaceAll("ß", "ss")
    .replaceAll("ä", "a")
    .replaceAll("ö", "o")
    .replaceAll("ü", "u")
    .replaceAll("ae", "a")
    .replaceAll("oe", "o")
    .replaceAll("ue", "u")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Accepts part of a name too ("Frankfurt" for "Frankfurt am Main"). Lenient on purpose:
 * it only decides whether to show a hint.
 */
export function cityFits(city: string, cities: readonly string[]): boolean {
  const typed = normalizeCity(city);
  if (!typed) return true;
  return cities.some((c) => {
    const known = normalizeCity(c);
    return known === typed || known.startsWith(`${typed} `) || typed.startsWith(`${known} `);
  });
}
