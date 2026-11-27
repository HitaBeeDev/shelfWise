import { INTL_LOCALE, type Locale } from "./config";

const cache = new Map<Locale, ReturnType<typeof build>>();

function build(lang: Locale) {
  const tag = INTL_LOCALE[lang];
  const dateTime = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const date = new Intl.DateTimeFormat(tag, { day: "numeric", month: "long", year: "numeric" });
  const shortDate = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const dayMonth = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short" });
  const number = new Intl.NumberFormat(tag);
  const list = new Intl.ListFormat(tag, { style: "long", type: "conjunction" });
  const ordinal = new Intl.PluralRules("en-GB", { type: "ordinal" });
  const suffix: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };
  return {
    /** "27 Nov 2026, 14:05" / "27. Nov. 2026, 14:05" */
    dateTime: (iso: string | Date) => dateTime.format(new Date(iso)),
    /** "27 November 2026" / "27. November 2026" */
    date: (iso: string | Date) => date.format(new Date(iso)),
    /** "27 Nov 2026" / "27. Nov. 2026" */
    shortDate: (iso: string | Date) => shortDate.format(new Date(iso)),
    /** "27 Nov" / "27. Nov." */
    dayMonth: (iso: string | Date) => dayMonth.format(new Date(iso)),
    number: (n: number) => number.format(n),
    /** "a, b and c" / "a, b und c" */
    list: (items: readonly string[]) => list.format(items),
    /** "1st" / "1." */
    ordinal: (n: number) => (lang === "de" ? `${n}.` : `${n}${suffix[ordinal.select(n)]}`),
  };
}

/** Date, number and list formatting for one language (cached per language). */
export function formatters(lang: Locale) {
  let f = cache.get(lang);
  if (!f) cache.set(lang, (f = build(lang)));
  return f;
}

export type Formatters = ReturnType<typeof formatters>;
