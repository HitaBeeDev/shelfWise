import { area } from "../../define";

export const accountOrderList = area({
  // Order list
  // Account → My orders: "Your orders." (the order archive)
  "archive.kickerSection": ["Your orders", "Deine Bestellungen"],
  "archive.your": ["Your", "Deine"],
  "archive.orders": ["orders", "Bestellungen"],
  "archive.tagline": [
    "Every order, every story, all in one place.",
    "Jede Bestellung, jede Geschichte, alles an einem Ort.",
  ],
  "archive.total.one": ["Order", "Bestellung"],
  "archive.total.other": ["Total orders", "Bestellungen insgesamt"],
  "archive.history": ["Order history", "Bestellverlauf"],
  "archive.demo": [
    "Portfolio demo: test payments, simulated parcels. No real charges or shipments.",
    "Portfolio-Demo: Testzahlungen, simulierte Pakete. Keine echten Zahlungen oder Sendungen.",
  ],
  "archive.empty.kicker": ["Nothing on record yet", "Noch nichts verzeichnet"],
  "archive.empty.line1": ["Your next", "Deine nächste"],
  "archive.empty.line2": ["great read", "große Lektüre"],
  "archive.empty.text": [
    "Your demo orders and their status will appear here.",
    "Deine Demo-Bestellungen und ihr Status erscheinen hier.",
  ],
  "archive.explore": ["Explore books", "Bücher entdecken"],
  "archive.noMatch": ["No orders match your filters.", "Keine Bestellung passt zu deinen Filtern."],
  "archive.date": ["Date", "Datum"],
  "archive.anyDate": ["Any date", "Beliebiges Datum"],
  "archive.fromWord": ["From", "Ab"],
  "archive.untilWord": ["Until", "Bis"],
  "archive.dateRange": ["Order date", "Bestelldatum"],
  "archive.clearDates": ["Clear dates", "Daten löschen"],
  "archive.apply": ["Done", "Fertig"],
  "archive.anyStatus": ["All statuses", "Alle Status"],
  "archive.details": ["Details of {number}", "Details zu {number}"],
  "archive.more": ["+{count}", "+{count}"],
  "archive.qty": ["× {count}", "× {count}"],
  "archive.fullOrder": ["Full order details", "Alle Bestelldetails"],
  "archive.invoice": ["Invoice", "Rechnung"],
  "archive.changeOrCancel": ["Change or cancel", "Ändern oder stornieren"],
  "archive.simulated": ["Simulated", "Simuliert"],
  "archive.detailsFailed": [
    "The details didn't load.",
    "Die Details konnten nicht geladen werden.",
  ],
  "orderList.loading": ["Loading your orders…", "Deine Bestellungen werden geladen…"],
  "orderList.error": [
    "Couldn't load your orders",
    "Deine Bestellungen konnten nicht geladen werden",
  ],
  "orderList.noMatch": ["No orders match", "Keine passenden Bestellungen"],
  "orderList.noMatchHint": [
    "Try another title or order number, or clear the filters.",
    "Probier einen anderen Titel oder eine andere Bestellnummer, oder setz die Filter zurück.",
  ],
  "orderList.clear": ["Clear filters", "Filter zurücksetzen"],
  "orderList.empty": ["No orders yet", "Noch keine Bestellungen"],
  "orderList.emptyHint": [
    "When you buy a book, it shows up here with its delivery status.",
    "Wenn du ein Buch kaufst, erscheint es hier mit seinem Lieferstatus.",
  ],
  "orderList.find": ["Find a book", "Ein Buch finden"],
  "orderList.books.one": ["1 book", "1 Buch"],
  "orderList.books.other": ["{count} books", "{count} Bücher"],
  "orderList.filter": ["Filter my orders", "Meine Bestellungen filtern"],
  "orderList.search": ["Search", "Suche"],
  "orderList.searchPlaceholder": ["Book title or order number", "Buchtitel oder Bestellnummer"],
  "orderList.status": ["Status", "Status"],
  "orderList.any": ["Any", "Alle"],
  "orderList.from": ["From", "Von"],
  "orderList.to": ["To", "Bis"],

  // Returns on an order
  "returns.title": ["Returns", "Rücksendungen"],
  "returns.refund": [" · refund {amount}", " · Erstattung {amount}"],
  "returns.replacement": [" · replacement", " · Ersatz"],
  "returns.labelHint": [
    "Print the label, pack the books with it, and hand the parcel in at any DHL point within 14 days. Postage is on us.",
    "Druck das Etikett aus, pack die Bücher damit ein und gib das Paket innerhalb von 14 Tagen bei einer DHL-Stelle ab. Das Porto übernehmen wir.",
  ],
  "returns.download": ["Download return label (PDF)", "Rücksendeetikett herunterladen (PDF)"],
});
