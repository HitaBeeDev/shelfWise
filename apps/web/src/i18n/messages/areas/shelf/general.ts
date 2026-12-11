import { area } from "../../define";

export const shelfGeneral = area({
  "shelfStatus.WANT_TO_READ": ["Want to read", "Will ich lesen"],
  "shelfStatus.READING": ["Reading", "Lese ich gerade"],
  "shelfStatus.READ": ["Read", "Gelesen"],
  "shelf.noStatus": ["No status", "Kein Status"],
  "shelf.all": ["All", "Alle"],
  "shelf.history": ["History", "Verlauf"],

  // Book page
  "owned.title": ["You already own this.", "Das hast du schon."],
  "owned.bought": [
    "You bought the {format} here on {date} (<link>order {number}</link>).",
    "Du hast die Ausgabe ({format}) hier am {date} gekauft (<link>Bestellung {number}</link>).",
  ],
  "owned.shelf": [
    "Your bookshelf says you have a copy.",
    "Laut deinem Bücherregal hast du ein Exemplar.",
  ],
  "owned.book": ["book", "Buch"],
  "picker.on": ["On your bookshelf", "In deinem Bücherregal"],
  "picker.label": ["Bookshelf", "Bücherregal"],
  "picker.short": ["Shelf", "Regal"],
  "picker.add": ["Add to bookshelf…", "Ins Bücherregal…"],

  // View
  "shelfView.error": [
    "Couldn't load your bookshelf",
    "Dein Bücherregal konnte nicht geladen werden",
  ],
  "shelfView.addElsewhere": ["Add a book from elsewhere", "Buch von anderswo hinzufügen"],
  "shelfView.importExport": ["Import / export", "Import / Export"],
  "shelfView.empty": ["Your bookshelf is empty", "Dein Bücherregal ist leer"],
  "shelfView.emptyHint": [
    "Mark books as Want to read, Reading or Read on their page, add one from elsewhere, or import a Goodreads export. Buying a book doesn't put it here.",
    "Markiere Bücher auf ihrer Seite mit „Will ich lesen“, „Lese ich gerade“ oder „Gelesen“, füg eins von anderswo hinzu oder importier einen Goodreads-Export. Ein gekauftes Buch landet nicht automatisch hier.",
  ],
  "shelfView.browse": ["Browse books", "Bücher ansehen"],
  "shelfView.show": ["Show", "Anzeigen"],
  "shelfView.search": ["Search your bookshelf", "Dein Bücherregal durchsuchen"],
  "shelfView.searchPlaceholder": ["Title, author or ISBN", "Titel, Autor:in oder ISBN"],
  "shelfView.tag": ["Tag", "Schlagwort"],
  "shelfView.nothing": [
    "Nothing here with these filters.",
    "Mit diesen Filtern gibt es hier nichts.",
  ],
  "shelfView.historyEmpty": [
    "Books you mark Read show up here.",
    "Bücher, die du als „Gelesen“ markierst, erscheinen hier.",
  ],
  "shelfView.noDate": ["No date", "Ohne Datum"],
  "shelfView.books.one": ["· 1 book", "· 1 Buch"],
  "shelfView.books.other": ["· {count} books", "· {count} Bücher"],
});
