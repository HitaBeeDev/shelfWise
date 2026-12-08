import { Injectable } from "@nestjs/common";

type Country = "DE" | "AT" | "CH";

/**
 * `null` means no answer; `[]` means the service knows no such postal code.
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
 * OpenPLZ: free open data for DE, AT and CH. Only the postal code is sent, from our server,
 * so never the shopper's IP. In Austria the municipality is offered too, since addresses
 * often use it.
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
