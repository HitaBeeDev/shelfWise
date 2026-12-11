import { area } from "../../define";

export const accountTimeline = area({
  // Timeline
  "timeline.label": ["Order status", "Bestellstatus"],
  "timeline.current": [" (current step)", " (aktueller Schritt)"],
  "timeline.notYet": [" (not yet)", " (noch nicht)"],
  "timeline.tracking": ["Tracking number", "Sendungsnummer"],
  "timeline.refunded": [
    "The full amount went back to your payment method.",
    "Der volle Betrag ging an deine Zahlungsart zurück.",
  ],
  "timeline.expired": [
    "It wasn't paid in time, so nothing was charged.",
    "Sie wurde nicht rechtzeitig bezahlt, deshalb wurde nichts berechnet.",
  ],

  // Payment methods
  "methods.saved": ["Saved payment methods", "Gespeicherte Zahlungsarten"],
  "methods.count.one": ["{count} method", "{count} Zahlungsart"],
  "methods.count.other": ["{count} methods", "{count} Zahlungsarten"],
  "methods.removed": ["Payment method removed", "Zahlungsart entfernt"],
  "methods.removeFailed": ["Couldn't remove it", "Konnte nicht entfernt werden"],
  "methods.removing": ["Removing…", "Wird entfernt…"],
  "methods.removeTitle": ["Remove payment method", "Zahlungsart entfernen"],
  "methods.removeHint": [
    "Checkout won't offer it any more. Past orders stay as they are, and you can save it again when you next pay.",
    "Die Kasse bietet sie dann nicht mehr an. Frühere Bestellungen bleiben unverändert, und du kannst sie beim nächsten Bezahlen wieder speichern.",
  ],
  "methods.error": [
    "Couldn't load your payment methods",
    "Deine Zahlungsarten konnten nicht geladen werden",
  ],
  "methods.empty": ["No saved payment methods.", "Keine gespeicherten Zahlungsarten."],
  "methods.emptyHint": [
    "You can save a test payment method during demo checkout.",
    "Beim Demo-Checkout kannst du eine Test-Zahlungsart speichern.",
  ],
  "methods.demoNote": [
    "Portfolio demo — no real charges. Please do not enter real payment details.",
    "Portfolio-Demo – es wird nichts belastet. Bitte gib keine echten Zahlungsdaten ein.",
  ],
  "methods.expired": ["Expired", "Abgelaufen"],
  "methods.expiresOn": ["Expires {date}", "Gültig bis {date}"],
  "methods.mandate": ["SEPA mandate on file", "SEPA-Mandat hinterlegt"],
  "methods.testCard": ["Test card", "Testkarte"],
  "methods.testAccount": ["Test account", "Testkonto"],
  "methods.try.title": ["Try it with test details", "Mit Testdaten ausprobieren"],
  "methods.try.intro": [
    "Add a book to your cart, pay with these at checkout and tick “{save}”.",
    "Leg ein Buch in den Warenkorb, bezahl an der Kasse mit diesen Daten und wähle „{save}“.",
  ],
  "methods.try.visa": ["Visa test card", "Visa-Testkarte"],
  "methods.try.mastercard": ["Mastercard test card", "Mastercard-Testkarte"],
  "methods.try.name": ["Name on card", "Name auf der Karte"],
  "methods.try.nameValue": ["Demo Reader", "Demo Reader"],
  "methods.try.expiry": ["Expiry", "Ablaufdatum"],
  "methods.try.expiryHint": ["or any future date", "oder ein beliebiges künftiges Datum"],
  "methods.try.cvc": ["CVC", "CVC"],
  "methods.try.cvcHint": ["or any 3 digits", "oder beliebige 3 Ziffern"],
  "methods.try.iban": ["SEPA test IBAN", "SEPA-Test-IBAN"],
  "methods.try.cart": ["Go to your cart", "Zum Warenkorb"],
  "methods.try.lede": [
    "Everything you need to test the checkout.",
    "Alles, was du zum Testen der Kasse brauchst.",
  ],
  "methods.try.copy": ["Copy {label}", "{label} kopieren"],
  "methods.try.copied": ["Copied", "Kopiert"],
  "methods.try.copyFailed": [
    "Couldn't copy. Select it instead.",
    "Kopieren nicht möglich. Bitte markieren.",
  ],

  // Personalization settings
  "personalSettings.body": [
    "When on, the homepage shows shelves picked for you: the next book in series you bought from, more by your authors, books like the ones you opened, and picks from your purchases, ratings, interests and the books you marked “Not interested”. When off, you see the same homepage as everyone else, and none of that is used.",
    "Wenn eingeschaltet, zeigt die Startseite Regale für dich: das nächste Buch aus Reihen, aus denen du gekauft hast, mehr von deinen Autor:innen, Bücher wie die, die du geöffnet hast, und Vorschläge aus deinen Käufen, Bewertungen, Interessen und den Büchern, die du mit „Kein Interesse“ markiert hast. Wenn ausgeschaltet, siehst du dieselbe Startseite wie alle anderen, und nichts davon wird verwendet.",
  ],
  "personalSettings.onSince": ["On since {date}.", "Eingeschaltet seit {date}."],
  "personalSettings.off": ["Off.", "Ausgeschaltet."],
  "personalSettings.data": ["How we use your data", "Wie wir deine Daten nutzen"],
});
