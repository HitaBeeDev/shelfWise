/** Longest slug (a trailing dash is trimmed): URLs stay readable for very long titles. */
export const MAX_SLUG_LENGTH = 80;

/**
 * Cyrillic → Latin (a simple, URL-friendly romanisation): "Мы" → "my". Without it a
 * title in another script slugged to nothing, and Zamyatin's *Мы* became `paperback-en`.
 */
const CYRILLIC: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
  і: "i",
  ї: "yi",
  є: "ye",
  ґ: "g",
};

/**
 * URL slug from a title or name: "Naokos Lächeln" → "naokos-laecheln". German umlauts
 * and ß are spelled out, Cyrillic is romanised, other accents are dropped; at most
 * MAX_SLUG_LENGTH characters. Used by the seed, the API and the mock, so a book or
 * author gets the same slug everywhere. Can be "" (a title with no letters or digits):
 * callers supply a fallback.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .replace(/[Ѐ-ӿ]/g, (char) => CYRILLIC[char] ?? char)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/, "");
}
