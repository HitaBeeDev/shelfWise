import { z } from "zod";

/** ISO 3166-1 alpha-2. Only the countries we ship to (see SHIPPING_COUNTRIES). */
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
 * An address as stored and shown. Each message says how to fix the field. The postal
 * code's shape per country is checked by `deliverableAddressSchema`, for addresses
 * people type in (orders keep whatever they were placed with).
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
export const savedAddressInputSchema = withPostalCodeCheck(
  addressSchema.extend({
    label: labelSchema.optional(),
    isDefault: z.boolean().optional(),
  }),
);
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

/* ── Postal code ↔ city (CHECKLIST 25.7) ───────────────────────────────── */

type Country = z.infer<typeof countrySchema>;

/** What a postal code looks like where we ship: 5 digits in Germany, 4 in AT and CH. */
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

/** "Postal code needs 5 digits for Germany": the field error for a code of the wrong shape. */
export function postalCodeFormatMessage(country: Country): string {
  return `Postal code needs ${POSTAL_CODE_DIGITS[country]} digits for ${COUNTRY_NAME[country]}`;
}

const isCountry = (v: unknown): v is Country => v === "DE" || v === "AT" || v === "CH";

/**
 * Adds the per-country postal code check to an address object, on `postalCode`. It runs
 * as soon as the code and country are filled in, even while other fields still have
 * errors, so the reader sees it next to the field right away.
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

/** ★ An address someone types in (checkout, address book, changing an order's address). */
export const deliverableAddressSchema = withPostalCodeCheck(addressSchema);

/** `GET /checkout/places?country=DE&postalCode=10115`. */
export const placesQuerySchema = z.object({
  country: countrySchema,
  postalCode: z.string().trim().max(12),
});
export type PlacesQuery = z.infer<typeof placesQuerySchema>;

/**
 * The towns a postal code belongs to, for checkout's suggestions. `known` false: no
 * answer (a code that can't exist, or the lookup service didn't respond); suggest
 * nothing then. `known` true with no cities: no such postal code in that country.
 */
export const placesSchema = z.object({
  known: z.boolean(),
  cities: z.array(z.string()),
});
export type Places = z.infer<typeof placesSchema>;

/**
 * A town name for comparing: case, accents and German spelling variants aside ("Muenchen"
 * = "München" = "munchen", "Strasse" = "Straße"), single spaces.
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
 * Whether a typed city fits one of the postal code's towns: the same name, or a part of
 * it ("Berlin-Mitte" for Berlin, "Frankfurt" for "Frankfurt am Main", "Wien" for
 * "Wien, Innere Stadt"). Lenient on purpose: it only decides whether to show a hint.
 */
export function cityFits(city: string, cities: readonly string[]): boolean {
  const typed = normalizeCity(city);
  if (!typed) return true;
  return cities.some((c) => {
    const known = normalizeCity(c);
    return known === typed || known.startsWith(`${typed} `) || typed.startsWith(`${known} `);
  });
}
