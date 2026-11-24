import { DELIVERY_POINT_LABEL, type DeliveryPointType } from "./schemas/checkout";

/**
 * ★ Made-up DHL pickup points for the portfolio demo (CHECKLIST 25.7): no DHL account, no
 * real locations. The same postal code always gives the same four points (seeded by
 * the code), sorted by distance, so the checkout looks real and tests are stable. Every
 * point says it's a demo.
 */
export interface DemoPickupPoint {
  type: DeliveryPointType;
  /** Three digits, as DHL numbers them. */
  number: string;
  name: string;
  street: string;
  postalCode: string;
  city: string;
  distanceMeters: number;
}

const STREETS = [
  "Hauptstraße",
  "Bahnhofstraße",
  "Marktplatz",
  "Schulstraße",
  "Gartenweg",
  "Lindenallee",
  "Kirchgasse",
  "Am Rathaus",
] as const;
const HOSTS = ["Kiosk am Markt", "Schreibwaren Lange", "REWE", "Getränke Hoffmann"] as const;

/** A small seeded PRNG (mulberry32): deterministic, good enough for fake data. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function demoPickupPoints(
  postalCode: string,
  city: string,
  type: DeliveryPointType,
): DemoPickupPoint[] {
  const code = postalCode.trim();
  if (!/^\d{5}$/.test(code)) return [];
  const next = random(Number(code) * 2 + (type === "PACKSTATION" ? 0 : 1));
  const used = new Set<string>();
  const points: DemoPickupPoint[] = [];
  while (points.length < 4) {
    const number = String(100 + Math.floor(next() * 900));
    if (used.has(number)) continue;
    used.add(number);
    const street = `${STREETS[Math.floor(next() * STREETS.length)]} ${1 + Math.floor(next() * 60)}`;
    const host = HOSTS[Math.floor(next() * HOSTS.length)];
    points.push({
      type,
      number,
      name:
        type === "PACKSTATION"
          ? `${DELIVERY_POINT_LABEL[type]} ${number}`
          : `${DELIVERY_POINT_LABEL[type]} ${number} (${host})`,
      street,
      postalCode: code,
      city: city.trim(),
      distanceMeters: 100 + Math.floor(next() * 2400),
    });
  }
  return points.sort((a, b) => a.distanceMeters - b.distanceMeters);
}
