import type { Address } from "@shelfwise/shared";

const READER = "Demo Reader";

/** Germany's placeholder names: no such street or town. */
export const HOME = {
  fullName: READER,
  line1: "Musterstraße 12",
  postalCode: "12345",
  city: "Musterstadt",
  country: "DE",
} satisfies Address;

export const WORK = {
  fullName: READER,
  line1: "Beispielallee 7",
  line2: "3rd floor",
  postalCode: "54321",
  city: "Beispielstadt",
  country: "DE",
} satisfies Address;
