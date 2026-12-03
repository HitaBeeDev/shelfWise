import { area } from "../define";

/** Search results, series, author and collection pages. */
export const catalogSearch = area({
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
  "search.dontHave": [
    "Looking for a book we don't have? <link>Ask us to order it</link>",
    "Suchst du ein Buch, das wir nicht haben? <link>Wir bestellen es für dich</link>",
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
  "search.try.order": [
    "Looking for one particular book? <link>Ask us to order it</link>: we can get most books in print within a few days.",
    "Suchst du ein bestimmtes Buch? <link>Wir bestellen es für dich</link>: Die meisten lieferbaren Bücher bekommen wir in wenigen Tagen.",
  ],
  "search.relatedGenres": ["Related genres", "Verwandte Genres"],
  "search.browseGenre": ["Or browse a genre:", "Oder stöbere in einem Genre:"],
  "search.popular": ["Popular books", "Beliebte Bücher"],
  "search.popular.inGerman": [" in German", " auf Deutsch"],
  "search.popular.inEnglish": [" in English", " auf Englisch"],
  "search.popular.under": [" under {price}", " unter {price}"],
  "search.isbn.title": ["We don't have ISBN {isbn}", "ISBN {isbn} haben wir nicht"],
  "search.isbn.body": [
    "No edition on our shelves has this ISBN. <link>Ask us to order it</link>: we can get most books in print within a few days. Or search by title or author instead.",
    "Keine Ausgabe in unseren Regalen hat diese ISBN. <link>Wir bestellen sie für dich</link>: Die meisten lieferbaren Bücher bekommen wir in wenigen Tagen. Oder such stattdessen nach Titel oder Autor:in.",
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

  // Collections
  "collection.notFound": ["Collection not found", "Sammlung nicht gefunden"],
  "collection.description": [
    "{title}: books chosen by Shelfwise.",
    "{title}: Bücher, ausgewählt von Shelfwise.",
  ],
  "collection.empty": ["No books here right now", "Gerade keine Bücher hier"],
  "collection.emptyHint": [
    "Every book on this shelf has left the shop. Have a look around the catalog.",
    "Alle Bücher aus diesem Regal sind weg. Sieh dich im Katalog um.",
  ],
  "collection.error": [
    "Couldn't load this collection",
    "Diese Sammlung konnte nicht geladen werden",
  ],

  // Series
  "seriesPage.notFound": ["Series not found", "Reihe nicht gefunden"],
  "seriesPage.title": ["{name} series", "Reihe: {name}"],
  "seriesPage.description": [
    "Every {name} book in the shop, in order, with box sets.",
    "Alle Bücher der Reihe {name} im Shop, in Reihenfolge, mit Schubern.",
  ],
  "seriesPage.error": ["Couldn't load this series", "Diese Reihe konnte nicht geladen werden"],
  "seriesPage.eyebrow": ["Series", "Reihe"],
  "seriesPage.inShop.one": ["1 volume in the shop", "1 Band im Shop"],
  "seriesPage.inShop.other": ["{count} volumes in the shop", "{count} Bände im Shop"],
  "seriesPage.missing.one": [
    " · volume {numbers} not in the shop",
    " · Band {numbers} nicht im Shop",
  ],
  "seriesPage.missing.other": [
    " · volumes {numbers} not in the shop",
    " · Bände {numbers} nicht im Shop",
  ],
  "seriesPage.order": ["Order", "Reihenfolge"],
  "seriesPage.publication": ["Publication order", "Erscheinungsreihenfolge"],
  "seriesPage.reading": ["Reading order", "Lesereihenfolge"],
  "seriesPage.volumes": ["Volumes", "Bände"],
  "seriesPage.nthToRead": ["{nth} to read · volume {n}", "{nth} zum Lesen · Band {n}"],
  "seriesPage.volume": ["Volume {n}", "Band {n}"],
  "seriesPage.volumesN": ["Volumes {numbers}", "Bände {numbers}"],
  "seriesPage.notInShop": ["Not in the shop", "Nicht im Shop"],
  "seriesPage.askOrder": ["Ask us to order it", "Wir bestellen es für dich"],
  "seriesPage.orderTitle": ["{name}, volume {n}", "{name}, Band {n}"],
  "seriesPage.missingReading.one": [
    "Not in the shop: volume {numbers} (by publication). <link>See where they fit</link>",
    "Nicht im Shop: Band {numbers} (nach Erscheinen). <link>Sieh, wo er hingehört</link>",
  ],
  "seriesPage.missingReading.other": [
    "Not in the shop: volumes {numbers} (by publication). <link>See where they fit</link>",
    "Nicht im Shop: Bände {numbers} (nach Erscheinen). <link>Sieh, wo sie hingehören</link>",
  ],
  "seriesPage.boxSets": ["Box sets", "Schuber"],
  "seriesPage.companions": ["Companion books", "Begleitbücher"],
  "seriesPage.also": ["Also:", "Auch:"],
  "seriesPage.youOwnThis": ["You own this", "Hast du schon"],
  "seriesPage.ownOf": ["You own {owned} of {total}", "Du besitzt {owned} von {total}"],
  "seriesPage.nextForYou": ["Next for you:", "Als Nächstes für dich:"],
  "seriesPage.nextVolume": ["Book {position}, {title}", "Band {position}, {title}"],
  "buyAll.label": ["Buy all volumes", "Alle Bände kaufen"],
  "buyAll.language": ["Language", "Sprache"],
  "buyAll.nothing": ["Nothing left to add", "Nichts mehr hinzuzufügen"],
  "buyAll.addAll": [
    "Add all {count} volumes to cart · {total}",
    "Alle {count} Bände in den Warenkorb · {total}",
  ],
  "buyAll.add.one": ["Add 1 volume to cart · {total}", "1 Band in den Warenkorb · {total}"],
  "buyAll.add.other": [
    "Add {count} volumes to cart · {total}",
    "{count} Bände in den Warenkorb · {total}",
  ],
  "buyAll.owned": ["Leaves out {numbers}: you own them. ", "Ohne {numbers}: Die hast du schon. "],
  "buyAll.unavailable": [
    "Leaves out {numbers}: not in stock in {language}.",
    "Ohne {numbers}: nicht vorrätig auf {language}.",
  ],
  "buyAll.alsoUnavailable": [
    "And {numbers}: not in stock in {language}.",
    "Und ohne {numbers}: nicht vorrätig auf {language}.",
  ],

  // Authors
  "authorPage.notFound": ["Author not found", "Autor:in nicht gefunden"],
  "authorPage.description": [
    "Books by {name} in English and German.",
    "Bücher von {name} auf Englisch und Deutsch.",
  ],
  "authorPage.eyebrow": ["Author", "Autor:in"],
  "authorPage.otherBooks": ["Other books, newest first", "Weitere Bücher, neueste zuerst"],
  "authorPage.count.one": ["1 book in the shop", "1 Buch im Shop"],
  "authorPage.count.other": ["{count} books in the shop", "{count} Bücher im Shop"],
  "authorPage.empty": ["No books in stock right now", "Gerade keine Bücher vorrätig"],
  "authorPage.emptyHint": [
    "We don't have any books by {name} at the moment.",
    "Im Moment haben wir keine Bücher von {name}.",
  ],
  "authorPage.error": [
    "Couldn't load this author",
    "Diese Autorin oder dieser Autor konnte nicht geladen werden",
  ],
  "authorPage.portrait": ["Portrait of {name}", "Porträt von {name}"],
  "authorPage.photo": ["Photo", "Foto"],
  "authorPage.via": [", via ", ", über "],
  "follow.unfollow": ["Unfollow {name}", "{name} nicht mehr folgen"],
  "follow.follow": ["Follow {name}", "{name} folgen"],
  "follow.signIn": ["Sign in to follow {name}", "Melde dich an, um {name} zu folgen"],
  "follow.following": ["Following", "Folge ich"],
  "follow.button": ["Follow", "Folgen"],
  "follow.willEmail": [
    "We'll email you when a new book of theirs arrives.",
    "Wir schreiben dir, wenn ein neues Buch erscheint.",
  ],
  "follow.getEmail": [
    "Get an email when a new book of theirs arrives.",
    "Erhalte eine E-Mail, wenn ein neues Buch erscheint.",
  ],
});
