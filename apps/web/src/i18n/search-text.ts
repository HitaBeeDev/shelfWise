import type { Locale } from "./config";

/**
 * What smart search understood ("Under €15", "In German") and why a book matched
 * ("title match", "well rated") arrive from the API in English (parse-query.ts,
 * search.service.ts `matchReasons`), worded the same for every reader so results cache
 * once. German pages translate them here; anything unknown is shown as it came. English
 * pages only rewrite amounts ("€15" → "15 €") so they match the shop's prices.
 * Chip labels are capitalised, reasons are lower case: both are matched case-insensitively
 * and keep the original's first-letter case.
 */
const EXACT: Record<string, string> = {
  "in german": "auf Deutsch",
  "in english": "auf Englisch",
  paperback: "Taschenbuch",
  hardcover: "gebundene Ausgabe",
  "gift: hardcovers first": "Geschenk: gebundene zuerst",
  thriller: "Thriller",
  mystery: "Krimi",
  fantasy: "Fantasy",
  romance: "Liebesroman",
  classics: "Klassiker",
  "literary fiction": "Literarische Belletristik",
  "historical fiction": "Historischer Roman",
  "science fiction": "Science-Fiction",
  biography: "Biografie",
  science: "Sachbuch Wissenschaft",
  "title match": "Titel passt",
  "original title match": "Originaltitel passt",
  "translated title match": "übersetzter Titel passt",
  "author match": "Autor:in passt",
  "publisher match": "Verlag passt",
  "matches your words": "passt zu deinen Worten",
  "short read": "kurze Lektüre",
  "well rated": "gut bewertet",
};

const PATTERNS: [RegExp, (...groups: string[]) => string][] = [
  [/^under (\d+) pages$/i, (n) => `unter ${n} Seiten`],
  [/^short reads first \(under (\d+) pages\)$/i, (n) => `kurze Bücher zuerst (unter ${n} Seiten)`],
  [/^under (€[\d.]+)$/i, (p) => `unter ${euro(p)}`],
  [/^up to (€[\d.]+)$/i, (p) => `bis ${euro(p)}`],
  [/^over (€[\d.]+)$/i, (p) => `über ${euro(p)}`],
  [/^(€[\d.]+)–(€[\d.]+)$/i, (a, b) => `${euro(a)}–${euro(b)}`],
  [/^published (\d{4})–(\d{4})$/i, (a, b) => `erschienen ${a}–${b}`],
  [/^published in (\d{4})$/i, (y) => `erschienen ${y}`],
  [/^published since (\d{4})$/i, (y) => `erschienen seit ${y}`],
  [/^published after (\d{4})$/i, (y) => `erschienen nach ${y}`],
  [/^published before (\d{4})$/i, (y) => `erschienen vor ${y}`],
  [/^(\d{4})s$/i, (y) => `${y}er`],
  [/^similar to (.+)$/i, (title) => `ähnlich wie ${title}`],
  [/^book (\d+) of (.+)$/i, (n, name) => `Band ${n} von ${name}`],
  [/^isbn (.+)$/i, (isbn) => `ISBN ${isbn}`],
  [/^by (.+)$/i, (name) => `von ${name}`],
  [/^like: (.+)$/i, (title) => `wie: ${title}`],
];

/** "€12.5" → "12,50 €" */
function euro(text: string): string {
  const value = Number(text.slice(1));
  return Number.isInteger(value) ? `${value} €` : `${value.toFixed(2).replace(".", ",")} €`;
}

const keepCase = (source: string, text: string) =>
  source.charAt(0) === source.charAt(0).toUpperCase()
    ? text.charAt(0).toUpperCase() + text.slice(1)
    : text.charAt(0).toLowerCase() + text.slice(1);

/** A search chip label or match reason in `lang`. */
export function localizeSearchText(lang: Locale, text: string): string {
  // Amounts read like every price in the shop (DECISIONS D2), in both languages.
  if (lang === "en") return text.replace(/€\d+(?:\.\d+)?/g, euro);
  const exact = EXACT[text.toLowerCase()];
  if (exact) return keepCase(text, exact);
  for (const [pattern, render] of PATTERNS) {
    const match = pattern.exec(text);
    if (match) return keepCase(text, render(...match.slice(1)));
  }
  return text;
}
