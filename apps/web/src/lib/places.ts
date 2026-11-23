import {
  cityFits,
  type Places,
  POSTAL_CODE_PATTERN,
  postalCodeLooksValid,
} from "@shelfwise/shared";

type Country = keyof typeof POSTAL_CODE_PATTERN;

const DIGITS: Record<Country, number> = { DE: 5, AT: 4, CH: 4 };
export const COUNTRY_NAME: Record<Country, string> = {
  DE: "Germany",
  AT: "Austria",
  CH: "Switzerland",
};

/**
 * ★ What to say under an address's postal code and city (CHECKLIST 25.7). Pure. Only
 * hints, never errors: the shopper may know better (a new street, a PO box town).
 *
 * - `format`: digits that can't be a postal code there ("Postal codes in Austria have 4 digits").
 * - `unknown`: a well-formed code the lookup doesn't know.
 * - `fill`: one town and no city typed yet: fill it in.
 * - `choose`: several towns and no city yet: offer them.
 * - `mismatch`: the typed city fits none of the code's towns: offer them.
 * - `none`: nothing to say (fits, still typing, or no answer from the lookup).
 */
export type PlaceHint =
  | { kind: "none" }
  | { kind: "format"; digits: number }
  | { kind: "unknown" }
  | { kind: "fill"; city: string }
  | { kind: "choose" | "mismatch"; cities: string[] };

export function placeHint(input: {
  country: Country;
  postalCode: string;
  city: string;
  places: Places | undefined;
}): PlaceHint {
  const code = input.postalCode.trim();
  if (!code) return { kind: "none" };
  if (!postalCodeLooksValid(input.country, code)) {
    // Only once it can't become valid by typing on: wrong characters, or too long.
    return /\D/.test(code) || code.length > DIGITS[input.country]
      ? { kind: "format", digits: DIGITS[input.country] }
      : { kind: "none" };
  }
  const places = input.places;
  if (!places?.known) return { kind: "none" };
  if (places.cities.length === 0) return { kind: "unknown" };
  if (!input.city.trim()) {
    return places.cities.length === 1
      ? { kind: "fill", city: places.cities[0]! }
      : { kind: "choose", cities: places.cities };
  }
  return cityFits(input.city, places.cities)
    ? { kind: "none" }
    : { kind: "mismatch", cities: places.cities };
}
