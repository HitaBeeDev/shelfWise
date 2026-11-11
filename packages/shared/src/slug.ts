/**
 * URL slug from a title or name: "Naokos Lächeln" → "naokos-laecheln". German umlauts
 * and ß are spelled out; other accents are dropped. Used by the mock and the API so a
 * book or author gets the same slug in both.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
