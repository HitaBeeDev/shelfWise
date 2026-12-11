import { area } from "../../define";

export const commonUiPrimitives = area({
  // UI primitives
  "ui.hidePassword": ["Hide password", "Passwort verbergen"],
  "ui.showPassword": ["Show password", "Passwort anzeigen"],
  "ui.pagination": ["Pagination", "Seitennavigation"],
  "ui.prevPage": ["Previous page", "Vorherige Seite"],
  "ui.nextPage": ["Next page", "Nächste Seite"],
  "ui.page": ["Page {n}", "Seite {n}"],
  "ui.notifications": ["Notifications", "Benachrichtigungen"],
  "ui.dismiss": ["Dismiss notification", "Benachrichtigung schließen"],
  "ui.theme": ["Colour theme", "Farbschema"],
  "ui.theme.system": ["System", "System"],
  "ui.theme.light": ["Light", "Hell"],
  "ui.theme.dark": ["Dark", "Dunkel"],

  // Addresses
  "address.fullName": ["Full name", "Vollständiger Name"],
  "address.line1": ["Street and house number", "Straße und Hausnummer"],
  "address.line2": ["Address line 2", "Adresszusatz"],
  "address.line2Hint": ["Apartment, c/o, company (optional).", "Wohnung, c/o, Firma (optional)."],
  "address.postalCode": ["Postal code", "Postleitzahl"],
  "address.city": ["City", "Ort"],
  "address.country": ["Country", "Land"],
  "country.DE": ["Germany", "Deutschland"],
  "country.AT": ["Austria", "Österreich"],
  "country.CH": ["Switzerland", "Schweiz"],
  "postal.format": [
    "Postal codes in {country} have {digits} digits.",
    "Postleitzahlen in {country} haben {digits} Ziffern.",
  ],
  "postal.unknown": [
    "We don't know {code} in {country}. Please check it (a brand-new postal code is fine).",
    "Wir kennen {code} in {country} nicht. Bitte prüfe sie (eine ganz neue Postleitzahl ist in Ordnung).",
  ],
  "postal.choose": [
    "{code} covers several towns. Which one?",
    "{code} gehört zu mehreren Orten. Zu welchem?",
  ],
  "postal.mismatchOne": ["{code} is {town}, not {city}.", "{code} ist {town}, nicht {city}."],
  "postal.mismatchMany": [
    "{code} is one of these towns, not {city}.",
    "{code} gehört zu einem dieser Orte, nicht zu {city}.",
  ],
  "postal.use": ["Use {town}", "{town} übernehmen"],

  // Book facts
  "format.PAPERBACK.label": ["Paperback", "Taschenbuch"],
  "format.HARDCOVER.label": ["Hardcover", "Gebundene Ausgabe"],
  "language.en": ["English", "Englisch"],
  "language.de": ["German", "Deutsch"],
  "availability.IN_STOCK": ["In demo stock", "Im Demo-Lager"],
  "availability.LOW_STOCK": ["Only {count} left", "Nur noch {count} da"],
  "availability.LAST_COPY": ["Out of print: the last copy", "Vergriffen: das letzte Exemplar"],
  "availability.LAST_COPIES": [
    "Out of print: last {count} copies",
    "Vergriffen: die letzten {count} Exemplare",
  ],
  "availability.TEMPORARILY_UNAVAILABLE": [
    "Temporarily unavailable",
    "Vorübergehend nicht lieferbar",
  ],
  "availability.OUT_OF_PRINT": ["Out of print", "Vergriffen"],
});
