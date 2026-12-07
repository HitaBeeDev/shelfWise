import type { Locale } from "./config";

/**
 * Messages that reach the shop in English: the API's error messages and the shared form
 * validation (`@shelfwise/shared` zod messages, the same on both sides). They stay English
 * at the source, so logs and the admin read alike, and are translated here at display.
 * Anything unknown is shown as it came.
 */
const EXACT: Record<string, string> = {
  // Validation (packages/shared/src/zod-messages.ts and schema messages)
  "This field is required.": "Dieses Feld ist erforderlich.",
  "Please check this value.": "Bitte prüfe diesen Wert.",
  "Enter an email address like name@example.com.":
    "Gib eine E-Mail-Adresse wie name@example.com ein.",
  "Enter a valid web address.": "Gib eine gültige Webadresse ein.",
  "Please check the format.": "Bitte prüfe das Format.",
  "Choose one of the options.": "Wähle eine der Optionen.",
  "Choose a star rating.": "Wähle eine Sternebewertung.",
  "Give the list a name": "Gib der Liste einen Namen",
  "Give it a title": "Gib ihm einen Titel",
  "Pick a Packstation or Postfiliale": "Wähle eine Packstation oder Postfiliale",
  "Pick a date": "Wähle ein Datum",
  "Pick at least one book": "Wähle mindestens ein Buch",
  "Remove the special characters": "Entferne die Sonderzeichen",
  "Tell us a little more (10 characters at least)": "Erzähl uns etwas mehr (mindestens 10 Zeichen)",
  "Tell us the title": "Nenn uns den Titel",
  "Enter the author": "Gib den Autor oder die Autorin ein",
  "Enter the title": "Gib den Titel ein",
  "That's not one of our codes": "Das ist keiner unserer Codes",
  "This IBAN isn't valid (check digits)": "Diese IBAN ist ungültig (Prüfziffern)",
  "Who is it for?": "Für wen ist sie?",
  "Enter your Postnummer: the 6 to 10 digits from the DHL app or customer card":
    "Gib deine Postnummer ein: die 6 bis 10 Ziffern aus der DHL-App oder von der Kundenkarte",
  "Enter a first and last name": "Gib Vor- und Nachnamen ein",
  "Enter the street and house number": "Gib Straße und Hausnummer ein",
  "Enter the postal code": "Gib die Postleitzahl ein",
  "Enter the town or city": "Gib den Ort ein",
  "Choose Germany, Austria or Switzerland: we only ship there":
    "Wähle Deutschland, Österreich oder die Schweiz: Nur dorthin liefern wir",
  "Your card number is incomplete or invalid": "Deine Kartennummer ist unvollständig oder ungültig",
  "Your card's security code is incomplete": "Der Sicherheitscode deiner Karte ist unvollständig",
  "Your card has expired": "Deine Karte ist abgelaufen",
  "Your name, so they know who it's from": "Dein Name, damit sie wissen, von wem es ist",
  "At least €5": "Mindestens 5 €",
  "At most €250": "Höchstens 250 €",
  "Invalid month": "Ungültiger Monat",
  "Account holder": "Kontoinhaber:in",
  "Name on the card": "Name auf der Karte",
  "A book is in the list twice": "Ein Buch steht zweimal in der Liste",
  "Choose a password different from your current one.":
    "Wähle ein anderes Passwort als dein aktuelles.",
  "Either a book from the shop or a title and author":
    "Entweder ein Buch aus dem Shop oder Titel und Autor:in",
  "Ends before it starts": "Endet, bevor es beginnt",
  "Finished before it was started?": "Beendet, bevor es angefangen wurde?",
  "Choose Standard or home delivery: Express doesn't go to a Packstation or Postfiliale":
    "Wähle Standard oder Lieferung nach Hause: Express liefert nicht an Packstation oder Postfiliale",
  "Choose Germany or home delivery: Packstations and Postfilialen are in Germany only":
    "Wähle Deutschland oder Lieferung nach Hause: Packstationen und Postfilialen gibt es nur in Deutschland",
  "Passwords don't match": "Die Passwörter stimmen nicht überein",
  "Passwords don't match.": "Die Passwörter stimmen nicht überein.",

  // Demo payments (packages/shared/src/schemas/payment.ts)
  "Payment succeeds": "Zahlung gelingt",
  "Asks for 3-D Secure, then succeeds": "Fragt nach 3-D Secure, dann gelingt sie",
  "Declined (insufficient funds)": "Abgelehnt (keine Deckung)",
  "Declined (generic)": "Abgelehnt (allgemein)",
  "Mastercard, succeeds": "Mastercard, gelingt",
  "Mandate accepted": "Mandat angenommen",
  "Debit fails (no funds)": "Lastschrift scheitert (keine Deckung)",
  "Your card has insufficient funds.": "Deine Karte ist nicht gedeckt.",
  "Your card was declined.": "Deine Karte wurde abgelehnt.",
  "Your bank refused the direct debit.": "Deine Bank hat die Lastschrift abgelehnt.",
  "You cancelled the payment at Klarna.": "Du hast die Zahlung bei Klarna abgebrochen.",
  "You cancelled the payment in Apple Pay.": "Du hast die Zahlung in Apple Pay abgebrochen.",
  "You cancelled the payment in Google Pay.": "Du hast die Zahlung in Google Pay abgebrochen.",
  "You cancelled the payment in PayPal.": "Du hast die Zahlung bei PayPal abgebrochen.",
  "The payment couldn't be completed. Nothing was charged; please try again.":
    "Die Zahlung konnte nicht abgeschlossen werden. Es wurde nichts belastet; bitte versuch es erneut.",
  "The payment didn't go through. Nothing was charged.":
    "Die Zahlung ist nicht durchgegangen. Es wurde nichts belastet.",
  "Enter the expiry date as MM / YY": "Gib das Ablaufdatum als MM / JJ ein",
  "Your card's expiry date is in the past":
    "Das Ablaufdatum deiner Karte liegt in der Vergangenheit",
  "Accept the SEPA Direct Debit mandate": "Erteile das SEPA-Lastschriftmandat",

  // Order changes and tracking (packages/shared/src/schemas/after-sales.ts)
  "The payment is authorised, so the shipping method is fixed.":
    "Die Zahlung ist autorisiert, deshalb ist die Versandart festgelegt.",
  "Payment is taken: the order can't be cancelled here any more (you can withdraw after delivery). The address can still change until it's packed.":
    "Die Zahlung ist erfolgt: Die Bestellung kann hier nicht mehr storniert werden (nach der Lieferung kannst du widerrufen). Die Adresse lässt sich noch ändern, bis gepackt wird.",
  "Your books are packed or on their way, so nothing can change any more.":
    "Deine Bücher sind gepackt oder unterwegs, deshalb lässt sich nichts mehr ändern.",
  "This order is closed.": "Diese Bestellung ist abgeschlossen.",
  "High parcel volume: your parcel arrives a day later.":
    "Hohes Paketaufkommen: Dein Paket kommt einen Tag später.",
  "Nobody was home. We'll try again on the next working day.":
    "Niemand war zu Hause. Wir versuchen es am nächsten Werktag erneut.",
  "Shelfwise warehouse, Berlin": "Shelfwise-Lager, Berlin",
  "Berlin-Mitte depot": "Depot Berlin-Mitte",
  "Parcel centre Börnicke": "Paketzentrum Börnicke",
  "Local delivery base": "Zustellbasis vor Ort",
  Recipient: "Empfänger:in",
  "Sold out": "Ausverkauft",
  Card: "Karte",
  "Gift card": "Gutschein",
  "SEPA Direct Debit": "SEPA-Lastschrift",
  "No longer sold": "Nicht mehr im Sortiment",

  // Bookshelf CSV import (lib/bookshelf.ts)
  "The file is empty.": "Die Datei ist leer.",
  "No title and author columns found. The first line needs headings such as Title and Author (or book_name and author_name).":
    "Keine Spalten für Titel und Autor:in gefunden. Die erste Zeile braucht Überschriften wie Title und Author (oder book_name und author_name).",
  "Not readable": "Nicht lesbar",

  // Form fallback (lib/forms.ts)
  "Something went wrong. Please try again.": "Etwas ist schiefgelaufen. Bitte versuch es erneut.",

  // API
  "Could not reach the server. Check your connection and try again.":
    "Der Server ist nicht erreichbar. Prüfe deine Verbindung und versuche es erneut.",
  "Some fields need attention.": "Einige Felder brauchen deine Aufmerksamkeit.",
  "Something went wrong on our side. Please try again.":
    "Bei uns ist etwas schiefgelaufen. Bitte versuche es erneut.",
  "Too many requests, please wait a moment and try again":
    "Zu viele Anfragen. Bitte warte einen Moment und versuche es erneut.",
  "Not signed in.": "Nicht angemeldet.",
  "Your session ended. Sign in again.": "Deine Sitzung ist abgelaufen. Melde dich erneut an.",
  "Sign in to continue.": "Melde dich an, um fortzufahren.",
  "Sign in to see your orders.": "Melde dich an, um deine Bestellungen zu sehen.",
  "Sign in to use your wishlist.": "Melde dich an, um deine Merkliste zu nutzen.",
  "Sign in to pay with a saved method.":
    "Melde dich an, um mit einer gespeicherten Zahlungsart zu zahlen.",
  "Sign in to ask us to order a book.": "Melde dich an, um uns um eine Bestellung zu bitten.",
  "Sign in to be told when this book is back.":
    "Melde dich an, um zu erfahren, wann das Buch wieder da ist.",
  "Invalid email or password.": "E-Mail oder Passwort ist falsch.",
  "Invalid email or password": "E-Mail oder Passwort ist falsch",
  "This link is invalid or has expired. Ask for a new one.":
    "Dieser Link ist ungültig oder abgelaufen. Fordere einen neuen an.",
  "No book with that slug.": "Dieses Buch gibt es nicht.",
  "No book with that address.": "Dieses Buch gibt es nicht.",
  "No order with that number.": "Keine Bestellung mit dieser Nummer.",
  "No parcel with that tracking number.": "Kein Paket mit dieser Sendungsnummer.",
  "No saved address with that id.": "Diese gespeicherte Adresse gibt es nicht.",
  "No saved payment method with that id.": "Diese gespeicherte Zahlungsart gibt es nicht.",
  "No wishlist with that id.": "Diese Merkliste gibt es nicht.",
  "No such request.": "Diese Anfrage gibt es nicht.",
  "An order needs at least one book.": "Eine Bestellung braucht mindestens ein Buch.",
  "A chosen book isn't on this order.": "Ein gewähltes Buch ist nicht in dieser Bestellung.",
  "A gift card can't be paid with a gift card.":
    "Ein Gutschein kann nicht mit einem Gutschein bezahlt werden.",
  "Nothing needs to be sent back for this one.": "Hier muss nichts zurückgeschickt werden.",
  "Orders paid with a gift card keep their shipping method.":
    "Mit Gutschein bezahlte Bestellungen behalten ihre Versandart.",
  "Tell us an email address to answer you at.":
    "Nenn uns eine E-Mail-Adresse, an die wir antworten können.",
  "That book isn't on this list.": "Dieses Buch steht nicht auf dieser Liste.",
  "That book isn't on this wishlist.": "Dieses Buch steht nicht auf dieser Merkliste.",
  "That book isn't on your shelf.": "Dieses Buch steht nicht in deinem Regal.",
  "That book is no longer in your cart.": "Dieses Buch ist nicht mehr in deinem Warenkorb.",
  "That line isn't on this order.": "Diese Position ist nicht in dieser Bestellung.",
  "That date is in the future.": "Dieses Datum liegt in der Zukunft.",
  "That's a different book. Add it as its own entry.":
    "Das ist ein anderes Buch. Füge es als eigenen Eintrag hinzu.",
  "The address can't change any more.": "Die Adresse kann nicht mehr geändert werden.",
  "The shipping method can't change any more.": "Die Versandart kann nicht mehr geändert werden.",
  "The demo payment provider is off on this server.":
    "Der Demo-Zahlungsanbieter ist auf diesem Server ausgeschaltet.",
  "The finish date is before the start date.": "Das Enddatum liegt vor dem Startdatum.",
  "The invoice is ready once the payment has gone through.":
    "Die Rechnung ist fertig, sobald die Zahlung eingegangen ist.",
  "The payment couldn't be started. Please try again.":
    "Die Zahlung konnte nicht gestartet werden. Bitte versuche es erneut.",
  "This book is in stock: you can order it now.":
    "Dieses Buch ist vorrätig: Du kannst es jetzt bestellen.",
  "This book is on your shelf already.": "Dieses Buch steht schon in deinem Regal.",
  "This book is sold out, so it stays saved for later.":
    "Dieses Buch ist ausverkauft und bleibt deshalb für später gemerkt.",
  "This book is sold out.": "Dieses Buch ist ausverkauft.",
  "This card is applied already.": "Dieser Gutschein ist schon angewendet.",
  "This edition is out of print: it won't be back.":
    "Diese Ausgabe ist vergriffen: Sie kommt nicht wieder.",
  "This edition isn't sold any more.": "Diese Ausgabe wird nicht mehr verkauft.",
  "This gift card has no balance left.": "Dieser Gutschein hat kein Guthaben mehr.",
  "This is your own list: what others buy stays a surprise.":
    "Das ist deine eigene Liste: Was andere kaufen, bleibt eine Überraschung.",
  "This order can't be cancelled.": "Diese Bestellung kann nicht storniert werden.",
  "This order can't be paid any more. Your books are still in your cart.":
    "Diese Bestellung kann nicht mehr bezahlt werden. Deine Bücher sind noch im Warenkorb.",
  "This order can't be paid any more.": "Diese Bestellung kann nicht mehr bezahlt werden.",
  "This order is paid already.": "Diese Bestellung ist bereits bezahlt.",
  "This order is partly paid with a gift card: cancel the whole order instead.":
    "Diese Bestellung ist teilweise mit Gutschein bezahlt: Storniere stattdessen die ganze Bestellung.",
  "This payment link isn't valid.": "Dieser Zahlungslink ist ungültig.",
  "This return wasn't accepted.": "Diese Rücksendung wurde nicht angenommen.",
  "This wishlist isn't shared, or the link has changed.":
    "Diese Merkliste ist nicht geteilt, oder der Link hat sich geändert.",
  "Those lines are shipped already, or aren't on this order.":
    "Diese Positionen sind schon versendet oder nicht in dieser Bestellung.",
  "Give the parcel two days; then we'll look for it.":
    "Gib dem Paket zwei Tage; danach suchen wir es.",
  "Nothing is left to pay: your gift cards cover the order.":
    "Es ist nichts mehr zu zahlen: Deine Gutscheine decken die Bestellung.",
  "Returns open once the order is delivered.":
    "Rücksendungen sind möglich, sobald die Bestellung zugestellt ist.",
  "The order hasn't been shipped yet.": "Die Bestellung wurde noch nicht versendet.",
  "We don't know this gift card code.": "Diesen Gutscheincode kennen wir nicht.",
  "Your gift cards don't cover the whole order. Choose a payment method.":
    "Deine Gutscheine decken nicht die ganze Bestellung. Wähle eine Zahlungsart.",
  "An account with this email already exists.": "Es gibt bereits ein Konto mit dieser E-Mail.",
  "Your current password is wrong.": "Dein aktuelles Passwort ist falsch.",
  "Please verify your email first.": "Bitte bestätige zuerst deine E-Mail-Adresse.",
};

const PATTERNS: [RegExp, (...groups: string[]) => string][] = [
  [/^Use at least (\d+) characters\.$/, (n) => `Verwende mindestens ${n} Zeichen.`],
  [/^Use at most (\d+) characters\.$/, (n) => `Verwende höchstens ${n} Zeichen.`],
  [/^Choose at least (\d+)\.$/, (n) => `Wähle mindestens ${n}.`],
  [/^Must be at least (.+)\.$/, (n) => `Muss mindestens ${n} sein.`],
  [/^Must be at most (.+)\.$/, (n) => `Darf höchstens ${n} sein.`],
  [
    /^Keep the message under (\d+) characters$/,
    (n) => `Die Nachricht darf höchstens ${n} Zeichen haben`,
  ],
  [
    /^Postal code needs (\d+) digits for (Germany|Austria|Switzerland)$/,
    (n, country) =>
      `Die Postleitzahl braucht ${n} Ziffern für ${{ Germany: "Deutschland", Austria: "Österreich", Switzerland: "die Schweiz" }[country]}`,
  ],
  [/^Request failed with status (\d+)$/, (n) => `Anfrage fehlgeschlagen (Status ${n})`],
];

/** The message in `lang`: German when known, otherwise as it came. */
export function localizeMessage(lang: Locale, message: string): string {
  if (lang === "en") return message;
  const exact = EXACT[message];
  if (exact) return exact;
  for (const [pattern, render] of PATTERNS) {
    const match = pattern.exec(message);
    if (match) return render(...match.slice(1));
  }
  return message;
}
