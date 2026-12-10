import type { Address } from "@shelfwise/shared";

import { A4 } from "./pdf.js";

/**
 * Made up for the demo; every page says the invoice isn't a tax document.
 */
export const DEMO_SELLER = {
  name: "Shelfwise Buchhandlung (Demo)",
  street: "Musterstraße 1",
  postalCity: "10115 Berlin",
  country: "Deutschland",
  vatId: "DE000000000 (Demo)",
  email: "rechnung@shelfwise.test",
} as const;

export const euro = (cents: number) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);
export const germanDate = (iso: string) => iso.slice(0, 10).split("-").reverse().join(".");
export const percent = (bps: number) => `${bps / 100} %`;

export const COUNTRY: Record<Address["country"], string> = {
  DE: "Deutschland",
  AT: "Österreich",
  CH: "Schweiz",
};

export const MARGIN = 56;
export const RIGHT = A4.width - MARGIN;
/** x positions; right edges for numbers. */
export const COL = { pos: MARGIN, item: MARGIN + 28, qty: 360, unit: 430, vat: 475, total: RIGHT };
export const ROW = 30;
export const PAGE_BOTTOM = A4.height - 110;
