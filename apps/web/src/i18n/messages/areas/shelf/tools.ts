import { area } from "../../define";

export const shelfTools = area({
  "csv.result": [
    "Imported: {added} added, {merged} already on your shelf",
    "Importiert: {added} hinzugefügt, {merged} schon im Regal",
  ],
  "csv.matched": [", {count} found in the shop", ", {count} im Shop gefunden"],
  "csv.skipped": [
    ", {count} skipped (your shelf is full)",
    ", {count} übersprungen (dein Regal ist voll)",
  ],

  // Account → Bookshelf: "Between the pages." (the reading journal)
  "journal.kickerSection": ["Your reading journey", "Deine Lesereise"],
  "journal.between": ["Between", "Zwischen"],
  "journal.pages": ["the pages", "den Zeilen"],
  "journal.tagline": [
    "The stories you've lived. The ones still waiting.",
    "Die Geschichten, die du gelebt hast. Und die, die noch warten.",
  ],
  "journal.onShelf.one": ["Book on your shelf", "Buch im Regal"],
  "journal.onShelf.other": ["Books on your shelf", "Bücher im Regal"],
  "journal.shelves": ["Your shelves", "Deine Regale"],
  "journal.ident.WANT_TO_READ": ["Someday.", "Irgendwann."],
  "journal.ident.READING": ["Right now.", "Gerade jetzt."],
  "journal.ident.READ": ["Remembered.", "Unvergessen."],
  "journal.makeItYours": ["Make it yours", "Mach es zu deinem"],
  "journal.empty.kicker": ["Your first chapter", "Dein erstes Kapitel"],
  "journal.empty.line1": ["Every reader", "Jedes Lesen"],
  "journal.empty.line2": ["starts somewhere", "beginnt irgendwo"],
  "journal.empty.text": [
    "Add a book you want to read, are reading, or have already finished.",
    "Füg ein Buch hinzu, das du lesen willst, gerade liest oder schon beendet hast.",
  ],
  "journal.empty.note": [
    "Buying a book doesn't add it here or mark it read.",
    "Ein Kauf stellt kein Buch hierher und markiert es nicht als gelesen.",
  ],
  "journal.shelfEmpty.WANT_TO_READ": [
    "Nothing waiting yet. Mark a book Want to read on its page, or add one from elsewhere.",
    "Noch nichts in Wartestellung. Markier ein Buch auf seiner Seite mit „Will ich lesen“ oder füg eins von anderswo hinzu.",
  ],
  "journal.shelfEmpty.READING": [
    "Not reading anything right now. Move a book here when you open it.",
    "Gerade liest du nichts. Verschieb ein Buch hierher, wenn du es aufschlägst.",
  ],
  "journal.shelfEmpty.READ": [
    "No finished books yet. They'll gather here, newest first.",
    "Noch keine beendeten Bücher. Sie sammeln sich hier, die neuesten zuerst.",
  ],
  "journal.since": ["Reading since {date}", "Lese ich seit {date}"],
  "journal.added": ["Added {date}", "Hinzugefügt am {date}"],
  "journal.finishedUndated": ["Finished, no date", "Beendet, ohne Datum"],
  "journal.moveLabel": ["Shelf of {title}: {status}", "Regal von {title}: {status}"],
  "journal.options": ["Edit {title}", "{title} bearbeiten"],
  "journal.remove": ["Remove {title} from your bookshelf", "{title} aus deinem Regal entfernen"],
  "journal.markedRead": ["Marked as read", "Als gelesen markiert"],
  "journal.markedReading": ["Now reading", "Liest du jetzt"],
  "journal.pageOf": ["Page {page} of {pages}", "Seite {page} von {pages}"],
  "journal.addTitle": ["Add a book", "Buch hinzufügen"],
  "journal.addHint": [
    "A book that isn't in this shop: typed in by you, private to you.",
    "Ein Buch, das es hier nicht gibt: von dir eingetragen, nur für dich.",
  ],
  "journal.ioTitle": ["Import & export", "Import & Export"],
  "journal.ioExport": ["Export", "Export"],
  "journal.ioImport": ["Import", "Import"],
  "journal.ioChoose": ["Choose a CSV file", "CSV-Datei wählen"],
  "journal.editTitle": ["Your reading record", "Dein Leseeintrag"],
  "challenge.kicker": ["Your {year} reading challenge", "Deine Lese-Challenge {year}"],
  "challenge.line1": ["One page", "Seite für"],
  "challenge.line2": ["at a time", "Seite"],
  "challenge.counts": [
    "Books count when you mark them Read with a finish date in {year}.",
    "Es zählen Bücher, die du als gelesen mit einem Enddatum in {year} markierst.",
  ],
  "challenge.completed": ["Books completed in {year}", "In {year} beendet"],
  "challenge.remaining.one": ["1 more story to go.", "Noch 1 Geschichte."],
  "challenge.remaining.other": ["{count} more stories to go.", "Noch {count} Geschichten."],
  "challenge.reached": ["Goal reached.", "Ziel erreicht."],
  "challenge.beyond.one": ["Goal reached, and 1 beyond.", "Ziel erreicht, und 1 darüber hinaus."],
  "challenge.beyond.other": [
    "Goal reached, and {count} beyond.",
    "Ziel erreicht, und {count} darüber hinaus.",
  ],
});
