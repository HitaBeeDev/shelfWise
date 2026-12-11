export const collator = (lang: string) =>
  new Intl.Collator(lang, { sensitivity: "base", numeric: true });
