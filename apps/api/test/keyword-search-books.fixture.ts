import { randomUUID } from "node:crypto";

export function keywordSearchBooks(
  word: (value: string) => string,
  workA: string,
  workB: string,
  workC: string,
  workD: string,
  original: string,
  translated: string,
  publisher: string,
) {
  const books = {
    inTitle: {
      title: `The ${word("frost")} Garden`,
      author: "Ada Example",
      desc: "Quiet.",
      price: 900,
      work: workA,
    },
    inDescription: {
      title: "Other Book",
      author: "Ada Example",
      desc: `A ${word("frost")} night.`,
      price: 900,
      work: workB,
    },
    byAuthor: {
      title: "Third Book",
      author: `Hiro ${word("murak")}`,
      desc: "Quiet.",
      price: 900,
      work: workB,
    },
    overBudget: {
      title: `${word("frost")} Expensive`,
      author: "Ada Example",
      desc: "Quiet.",
      price: 5000,
      work: workB,
    },
    keeperEn: { title: original, author: "Ada Example", desc: "Quiet.", price: 700, work: workC },
    keeperDe: {
      title: translated,
      author: "Ada Example",
      desc: "Leise.",
      price: 800,
      work: workC,
      language: "de",
    },
    orchardDe: {
      title: `${word("obstgarten")} Geschichten`,
      author: "Ada Example",
      desc: "Leise.",
      price: 800,
      work: workD,
      language: "de",
    },
    fromQuill: {
      title: "Fourth Book",
      author: "Ada Example",
      desc: "Quiet.",
      price: 900,
      work: workB,
      publisher,
    },
  } as Record<
    string,
    {
      title: string;
      author: string;
      desc: string;
      price: number;
      work: string;
      language?: string;
      publisher?: string;
    }
  >;
  const ids: Record<string, string> = Object.fromEntries(
    Object.keys(books).map((k) => [k, randomUUID()]),
  );

  return { books, ids };
}
