import type { Messages } from "../messages.types";

export const deHomeSections = {
  // Home: sections

  "info.delivery.title": "Lieferung",
  "info.delivery.body": "Nach {countries}, 2–4 Werktage. {price}, ab {free} versandkostenfrei.",
  "info.prices.title": "Buchpreisbindung",
  "info.prices.body":
    "Neue Bücher kosten hier per Gesetz genauso viel wie in jeder deutschen Buchhandlung.",
  "info.returns.title": "Rückgabe",
  "info.returns.body": "{days} Tage Bedenkzeit, ab dem Tag, an dem deine Bücher ankommen.",
  "info.demo.title": "Demo-Zahlungen",
  "info.demo.body":
    "Ein Portfolio-Shop: Bezahl mit der Testkarte 4242 4242 4242 4242. Es wird nichts belastet oder verschickt.",

  "book.soldOut": "Ausverkauft",
  "bookLang.en": "Englisch",
  "bookLang.de": "Deutsch",
  "books.count.one": "1 Buch",
  "books.count.other": "{count} Bücher",
} satisfies Partial<Messages>;
