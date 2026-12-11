import { area } from "../../define";

export const catalogSearchSearchPage = area({
  // Search page
  "search.meta": ["Search", "Suche"],
  "search.title": ["Search", "Suche"],
  "search.error": ["Search didn't work this time", "Die Suche hat diesmal nicht geklappt"],
  "search.empty.title": ["What are you in the mood for?", "Worauf hast du Lust?"],
  "search.empty.body": [
    "Describe it the way you'd tell a bookseller: a mood, a budget, a length, a language, or a book you loved.",
    "Beschreib es so, wie du es einer Buchhändlerin erzählen würdest: eine Stimmung, ein Budget, eine Länge, eine Sprache oder ein Buch, das du geliebt hast.",
  ],
  "search.results.one": ["1 book for “{q}”", "1 Buch für „{q}“"],
  "search.results.other": ["{count} books for “{q}”", "{count} Bücher für „{q}“"],
  "search.noExact": ["No books matched “{q}” exactly", "Kein Buch passt genau zu „{q}“"],
  "search.similarTo": [" · similar to ", " · ähnlich wie "],
  "search.matches": ["Matches:", "Passt:"],
  "search.alsoIn": ["Also in", "Auch als"],
  "search.notQuite": [
    "Not quite right? Remove a chip above, or describe it differently.",
    "Nicht ganz das Richtige? Entferne oben einen Chip oder beschreib es anders.",
  ],
  "search.didYouMean": ["Did you mean <link>{q}</link>?", "Meintest du <link>{q}</link>?"],
  "search.nothing.title": [
    "Nothing on the shelf matches all of that",
    "Nichts im Regal passt zu allem davon",
  ],
  "search.nothing.body": [
    "We never bend your limits (a book over budget won't sneak in), so the search came back empty. Some things to try:",
    "Wir biegen deine Grenzen nie zurecht (ein Buch über Budget schleicht sich nicht ein), deshalb ist die Suche leer. Das kannst du probieren:",
  ],
  "search.try.chip": [
    "Remove one of the chips above, for example the price or the length.",
    "Entferne einen der Chips oben, zum Beispiel den Preis oder die Länge.",
  ],
  "search.try.fewer": [
    "Use fewer words, or describe the mood instead of the plot.",
    "Verwende weniger Wörter oder beschreib die Stimmung statt der Handlung.",
  ],
  "search.try.spelling": [
    "Check the spelling of names. We catch small typos, not every one.",
    "Prüfe die Schreibweise von Namen. Kleine Tippfehler erkennen wir, aber nicht jeden.",
  ],
  "search.relatedGenres": ["Related genres", "Verwandte Genres"],
  "search.browseGenre": ["Or browse a genre:", "Oder stöbere in einem Genre:"],
  "search.popular": ["Popular books", "Beliebte Bücher"],
  "search.popular.inGerman": [" in German", " auf Deutsch"],
  "search.popular.inEnglish": [" in English", " auf Englisch"],
  "search.popular.under": [" under {price}", " unter {price}"],
  "search.isbn.title": ["We don't have ISBN {isbn}", "ISBN {isbn} haben wir nicht"],
  "search.isbn.body": [
    "No edition on our shelves has this ISBN. Try searching by title or author instead.",
    "Keine Ausgabe in unseren Regalen hat diese ISBN. Such stattdessen nach Titel oder Autor:in.",
  ],
  "search.delivery": [
    "Ships {ships} · arrives {range} · demo",
    "Versand {ships} · Lieferung {range} · Demo",
  ],
  "search.delivery.today": ["today", "heute"],
  "chips.label": ["How we read your search", "So haben wir deine Suche verstanden"],
  "chips.always": ["Always applied", "Immer angewendet"],
  "chips.preferences": ["Preferences", "Vorlieben"],
  "chips.preferencesHint": [
    "If nothing matches every preference, we drop them and say so.",
    "Wenn nichts zu allen Vorlieben passt, lassen wir sie weg und sagen es dir.",
  ],
  "chips.remove": ["{label}. Remove this from the search", "{label}. Aus der Suche entfernen"],
  "chips.useAgain": ["Use {what} again", "{what} wieder verwenden"],
  "constraint.price": ["price", "Preis"],
  "constraint.pages": ["length", "Länge"],
  "constraint.language": ["language", "Sprache"],
  "constraint.author": ["author", "Autor:in"],
  "constraint.genre": ["genre", "Genre"],
  "constraint.format": ["format", "Format"],
  "constraint.year": ["year", "Jahr"],
  "constraint.like": ["“like…”", "„wie…“"],
  "constraint.short": ["short reads first", "Kurze zuerst"],
  "constraint.gift": ["gift", "Geschenk"],
});
