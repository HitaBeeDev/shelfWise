import { area } from "../define";

/** The bookshelf (Account → Bookshelf) and its picker on the book page. */
export const shelf = area({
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
  "picker.add": ["Add to bookshelf…", "Ins Bücherregal…"],
  "picker.more": ["Progress, notes, rating", "Fortschritt, Notizen, Bewertung"],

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

  // Entry card
  "entry.myRating": ["Your rating: {rating} of 5", "Deine Bewertung: {rating} von 5"],
  "entry.statusOf": ["Status of {title}", "Status von {title}"],
  "entry.bought": ["Bought here", "Hier gekauft"],
  "entry.owned": ["Owned", "Im Besitz"],
  "entry.gone": ["No longer in the shop", "Nicht mehr im Shop"],
  "entry.elsewhere": ["From elsewhere", "Von anderswo"],
  "entry.started": ["Started {date}", "Begonnen am {date}"],
  "entry.finished": ["Finished {date}", "Beendet am {date}"],
  "entry.page": ["Page", "Seite"],
  "entry.of": ["of {pages}", "von {pages}"],
  "entry.percentRead": ["{title}: {percent}% read", "{title}: {percent} % gelesen"],
  "entry.tags": ["Tags", "Schlagwörter"],
  "entry.title": ["Title", "Titel"],
  "entry.author": ["Author", "Autor:in"],
  "entry.isbn": ["ISBN (optional)", "ISBN (optional)"],
  "entry.pages": ["Pages (optional)", "Seiten (optional)"],
  "entry.startedLabel": ["Started", "Begonnen"],
  "entry.finishedLabel": ["Finished", "Beendet"],
  "entry.rating": ["Your rating (private)", "Deine Bewertung (privat)"],
  "entry.noRating": ["No rating", "Keine Bewertung"],
  "entry.tagsHint": [
    "Your own shelves, separated by commas (up to {max})",
    "Deine eigenen Regale, durch Kommas getrennt (bis zu {max})",
  ],
  "entry.tagsPlaceholder": ["book club, summer 2026", "Buchclub, Sommer 2026"],
  "entry.notes": ["Private notes", "Private Notizen"],
  "entry.ownCopy": ["I own a copy", "Ich besitze ein Exemplar"],
  "entry.ownBought": [
    "You bought it here, so the book page says so anyway.",
    "Du hast es hier gekauft, das steht also ohnehin auf der Buchseite.",
  ],
  "entry.ownElsewhere": [
    "From another shop, a gift, a library sale … The book page will say you own it.",
    "Aus einem anderen Laden, ein Geschenk, ein Bibliotheksflohmarkt … Die Buchseite zeigt dann, dass du es besitzt.",
  ],

  // Tools
  "goal.label": ["Reading goal for {year}", "Leseziel für {year}"],
  "goal.save": ["Save goal", "Ziel speichern"],
  "goal.set": ["Set goal", "Ziel setzen"],
  "goal.counts": [
    "Books you mark Read with a finish date in {year} count.",
    "Es zählen Bücher, die du als „Gelesen“ mit einem Enddatum in {year} markierst.",
  ],
  "goal.soFar": [" {count} so far.", " Bisher {count}."],
  "goal.progress": [
    "<b>{read}</b> of {target} books read in {year}",
    "<b>{read}</b> von {target} Büchern in {year} gelesen",
  ],
  "goal.reached": [" · goal reached", " · Ziel erreicht"],
  "goal.change": ["Change", "Ändern"],
  "goal.aria": ["Reading goal {year}", "Leseziel {year}"],
  "elsewhere.intro": [
    "A book you have from somewhere else. Books from the shop go on the shelf from their page.",
    "Ein Buch, das du von woanders hast. Bücher aus dem Shop kommen über ihre Seite ins Regal.",
  ],
  "elsewhere.status": ["Status", "Status"],
  "elsewhere.add": ["Add to bookshelf", "Ins Bücherregal"],
  "csv.export": ["Export CSV ({count})", "CSV exportieren ({count})"],
  "csv.import": [
    "Import a Shelfwise or Goodreads CSV:",
    "Shelfwise- oder Goodreads-CSV importieren:",
  ],
  "csv.ready.one": ["{name}: 1 book to import", "{name}: 1 Buch zum Importieren"],
  "csv.ready.other": ["{name}: {count} books to import", "{name}: {count} Bücher zum Importieren"],
  "csv.leftOut.one": [", 1 line left out", ", 1 Zeile ausgelassen"],
  "csv.leftOut.other": [", {count} lines left out", ", {count} Zeilen ausgelassen"],
  "csv.line": ["Line {line}: {message}", "Zeile {line}: {message}"],
  "csv.more": ["… and {count} more", "… und {count} weitere"],
  "csv.importing": ["Importing {done} of {total}…", "Importiere {done} von {total}…"],
  "csv.go": ["Import {count}", "{count} importieren"],
  "csv.keep": [
    "Books already on your shelf keep what you set; the file only fills gaps.",
    "Bücher, die schon in deinem Regal stehen, behalten deine Angaben; die Datei füllt nur Lücken.",
  ],
  "csv.result": [
    "Imported: {added} added, {merged} already on your shelf",
    "Importiert: {added} hinzugefügt, {merged} schon im Regal",
  ],
  "csv.matched": [", {count} found in the shop", ", {count} im Shop gefunden"],
  "csv.skipped": [
    ", {count} skipped (your shelf is full)",
    ", {count} übersprungen (dein Regal ist voll)",
  ],
});
