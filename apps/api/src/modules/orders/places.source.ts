import { Injectable } from "@nestjs/common";

type Country = "DE" | "AT" | "CH";

/**
 * Where checkout's postal code ↔ town suggestions come from (CHECKLIST 25.7). Abstract so
 * tests swap in a fake and never call the network. `null`: no answer (down, timed out,
 * unexpected reply); `[]`: the service knows no such postal code.
 */
export abstract class PlacesSource {
  abstract townsFor(country: Country, postalCode: string): Promise<string[] | null>;
}

const BASE_URL = "https://openplzapi.org";
const TIMEOUT_MS = 3000;

interface OpenPlzLocality {
  name?: unknown;
  municipality?: { name?: unknown };
}

/**
 * ★ OpenPLZ API (openplzapi.org): free, no key, open data for DE, AT and CH. Only the
 * postal code is sent, from our server (so not the shopper's IP). Town names: the
 * locality, without a district after a comma ("Wien, Innere Stadt" → "Wien"); in Austria
 * also the municipality, which is what addresses often use.
 */
@Injectable()
export class OpenPlzSource extends PlacesSource {
  async townsFor(country: Country, postalCode: string): Promise<string[] | null> {
    const url = `${BASE_URL}/${country.toLowerCase()}/Localities?postalCode=${encodeURIComponent(postalCode)}&page=1&pageSize=50`;
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) return null;
      const body: unknown = await res.json();
      if (!Array.isArray(body)) return null;
      return townsFrom(body as OpenPlzLocality[], country);
    } catch {
      return null;
    }
  }
}

/** Unique town names in the order the service listed them, at most 10. Pure. */
export function townsFrom(localities: readonly OpenPlzLocality[], country: Country): string[] {
  const names: string[] = [];
  for (const l of localities) {
    const own = typeof l.name === "string" ? l.name.split(",")[0]!.trim() : "";
    const municipality =
      country === "AT" && typeof l.municipality?.name === "string"
        ? l.municipality.name.trim()
        : "";
    for (const name of [own, municipality]) {
      if (name && !names.includes(name)) names.push(name);
    }
  }
  return names.slice(0, 10);
}
