import { area } from "../../define";

export const paymentGeneral2 = area({
  "pay.saveHint": [
    "We keep the brand, the last 4 digits and the expiry date, never the full number.",
    "Wir speichern die Marke, die letzten 4 Ziffern und das Ablaufdatum, nie die vollständige Nummer.",
  ],
  "pay.useTest": ["Use", "Verwenden"],
  "pay.testDetails": [
    "Test details (demo provider, nothing is charged)",
    "Testdaten (Demo-Anbieter, nichts wird belastet)",
  ],

  // Dialogs
  "sim.note": [
    "Simulated {what} for this demo shop. In a live shop this would be the provider's own page; nothing is charged.",
    "Simulierte {what} für diesen Demo-Shop. In einem echten Shop wäre das die Seite des Anbieters; nichts wird belastet.",
  ],
  "sim.3ds": ["3-D Secure page", "3-D-Secure-Seite"],
  "sim.paypal": ["PayPal approval page", "PayPal-Freigabeseite"],
  "sim.klarna": ["Klarna checkout", "Klarna-Kasse"],
  "sim.sheet": ["{name} payment sheet", "{name}-Zahlungsfenster"],
  "sim.simulated": ["{name} (simulated)", "{name} (simuliert)"],
  "3ds.title": ["Confirm this payment", "Diese Zahlung bestätigen"],
  "3ds.description": [
    "Your bank asks you to confirm the payment with {card}.",
    "Deine Bank bittet dich, die Zahlung mit {card} zu bestätigen.",
  ],
  "3ds.fail": ["Fail authentication", "Authentifizierung fehlschlagen lassen"],
  "3ds.complete": ["Complete authentication", "Authentifizierung abschließen"],
  "3ds.merchant": ["Shelfwise (demo)", "Shelfwise (Demo)"],
  "3ds.body": [
    "Normally you'd approve this in your banking app or with a one-time code (Strong Customer Authentication, PSD2).",
    "Normalerweise bestätigst du das in deiner Banking-App oder mit einem Einmalcode (starke Kundenauthentifizierung, PSD2).",
  ],
  "redirect.signedIn": ["Signed in as {email}", "Angemeldet als {email}"],
  "redirect.cancel": ["Cancel and return to Shelfwise", "Abbrechen und zu Shelfwise zurück"],
  "redirect.confirm": ["Confirm", "Bestätigen"],
  "redirect.agree": ["Agree and pay", "Zustimmen und bezahlen"],
  "redirect.payShelfwise": ["Pay Shelfwise (demo)", "An Shelfwise zahlen (Demo)"],
  "redirect.how": ["How do you want to pay?", "Wie möchtest du zahlen?"],
  "redirect.later": ["Pay in 30 days", "In 30 Tagen zahlen"],
  "redirect.laterHint": ["Invoice, nothing to pay today", "Rechnung, heute nichts zu zahlen"],
  "redirect.in3": ["Pay in 3", "In 3 Raten"],
  "redirect.in3Hint": ["3 interest-free payments of {amount}", "3 zinsfreie Raten à {amount}"],
  "redirect.balance": [
    "Paid from your {name} balance or the card in your account. You come back to the shop once you agree.",
    "Bezahlt mit deinem {name}-Guthaben oder der Karte in deinem Konto. Du kommst zurück in den Shop, sobald du zustimmst.",
  ],
  "walletSheet.faceId": ["Confirm with Face ID", "Mit Face ID bestätigen"],
  "walletSheet.card": ["Card", "Karte"],
  "walletSheet.demoCard": ["Visa •••• 1881 (demo wallet)", "Visa •••• 1881 (Demo-Wallet)"],
  "walletSheet.pay": ["Pay", "Zahlen an"],
  "walletSheet.token": [
    "The wallet hands the shop a one-time card token, never the card number.",
    "Die Wallet gibt dem Shop ein Einmal-Token, nie die Kartennummer.",
  ],

  // Retry
  "retry.nothing": ["Nothing to pay here", "Hier ist nichts zu bezahlen"],
  "retry.see": ["See the order", "Bestellung ansehen"],
  "retry.error": ["We couldn't open this payment", "Diese Zahlung konnte nicht geöffnet werden"],
  "retry.order": ["Order", "Bestellung"],
  "retry.giftCards": [
    "{paid} of {total} is paid with gift cards.",
    "{paid} von {total} sind mit Gutscheinen bezahlt.",
  ],

  // Saved addresses
  "savedAddress.label": ["Saved address", "Gespeicherte Adresse"],
  "savedAddress.new": ["A new address", "Eine neue Adresse"],
  "savedAddress.default": [" (default)", " (Standard)"],
  "savedAddress.save": [
    "Save this address to my account",
    "Diese Adresse in meinem Konto speichern",
  ],
  "savedAddress.saveHint": [
    "Pick it next time; manage it under Account → Addresses.",
    "Wähl sie beim nächsten Mal aus; verwalten kannst du sie unter Konto → Adressen.",
  ],
});
