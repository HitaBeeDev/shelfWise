// Edition details from Open Library's edition record (CHECKLIST 25.1). Pure.
//
// Only what the record states: a feature named in the edition statement or title, a
// size and weight with units, an age written out ("ab 12 Jahren", "ages 8+"). Nothing
// is guessed from the genre; anything implausible is dropped rather than shown.

import type { Dimensions, EditionFeature } from "@shelfwise/shared";

/** Feature → how editions say it, in English or German. */
const FEATURES: [EditionFeature, RegExp][] = [
  ["illustrated", /\billustrated\b|\billustr\. ?ed|\billustriert|\bbebildert/i],
  ["annotated", /\bannotated\b|\bkommentiert|\bmit anmerkungen/i],
  ["largePrint", /\blarge[- ]print\b|\bgro(?:ß|ss)druck/i],
  ["signed", /\bsigned\b|\bsigniert/i],
  ["collectors", /\bcollector'?s\b|\bsammler(?:ausgabe|edition)/i],
  ["anniversary", /\banniversary\b|\bjubil[äa]ums/i],
  ["movieTieIn", /\b(?:movie|film|tv)[- ]tie[- ]in\b|\bfilmausgabe\b|\bdas buch zum film\b/i],
];

/** The features named anywhere in these texts (edition statement, titles, format). */
export function editionFeaturesOf(texts: readonly (string | undefined | null)[]): EditionFeature[] {
  const text = texts.filter(Boolean).join(" | ");
  return FEATURES.filter(([, pattern]) => pattern.test(text)).map(([feature]) => feature);
}

const MM_PER = { inches: 25.4, centimeters: 10, millimeters: 1 } as const;

/**
 * "6.7 x 4.2 x 0.9 inches" / "17.75 x 10.5 x 1 centimeters" → millimetres, height ×
 * width × depth. Incomplete ("24 x  x  centimeters") or implausible for a book ("2 x 5 x
 * 2 inches": wider than tall, 5 cm high) → null.
 */
export function dimensionsOf(raw: string | undefined): Dimensions {
  const match =
    /^\s*([\d.]+)\s*x\s*([\d.]+)\s*x\s*([\d.]+)\s*(inches|centimeters|millimeters)\s*$/i.exec(
      raw ?? "",
    );
  if (!match) return null;
  const factor = MM_PER[match[4]!.toLowerCase() as keyof typeof MM_PER];
  const [height, width, depth] = [match[1], match[2], match[3]].map((n) =>
    Math.round(Number(n) * factor),
  ) as [number, number, number];
  const plausible =
    height >= 100 && height <= 450 && width >= 70 && width <= 350 && depth >= 2 && depth <= 120;
  return plausible && height >= width ? { heightMm: height, widthMm: width, depthMm: depth } : null;
}

const GRAMS_PER = {
  grams: 1,
  g: 1,
  kilograms: 1000,
  kg: 1000,
  ounces: 28.3495,
  pounds: 453.592,
} as const;

/** "1.4 pounds" / "194 grams" → grams; a book between 40 g and 5 kg, else null. */
export function weightGramsOf(raw: string | undefined): number | null {
  const match = /^\s*([\d.]+)\s*(grams|g|kilograms|kg|ounces|pounds)\s*$/i.exec(raw ?? "");
  if (!match) return null;
  const grams = Math.round(
    Number(match[1]) * GRAMS_PER[match[2]!.toLowerCase() as keyof typeof GRAMS_PER],
  );
  return grams >= 40 && grams <= 5000 ? grams : null;
}

/** "ab 12 J." / "ab 8 Jahren" / "ages 8+" / "for ages 9-12" → the youngest age. */
const AGE = /\bab (\d{1,2}) ?(?:j\.|jahr)|\b(?:for )?ages? (\d{1,2}) ?(?:\+|and up|-\s?\d{1,2})/i;

export function readingAgeMinOf(texts: readonly (string | undefined | null)[]): number | null {
  const match = AGE.exec(texts.filter(Boolean).join(" | "));
  const age = match ? Number(match[1] ?? match[2]) : null;
  return age !== null && age <= 18 ? age : null;
}

/**
 * The title without a bracketed age note ("Hüter der Erinnerung. ( Ab 12 J.)." →
 * "Hüter der Erinnerung"; the age lives in its own field) and without the stray full stop
 * German Open Library records often end on ("Die Kunst des Krieges."). An ellipsis stays.
 */
export function titleWithoutAge(title: string): string {
  return title
    .replace(/\s*\(\s*ab \d{1,2} ?j(?:ahren|\.)?\s*\)\.?\s*$/i, "")
    .replace(/(?<!\.)\.\s*$/, "")
    .trim();
}
