import { area } from "../../define";

export const catalogSearchCollections = area({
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
});
