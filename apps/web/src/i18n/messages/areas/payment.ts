import { area } from "../define";

/** The payment step: Stripe, the simulated demo provider and its dialogs, pickup points. */
export const payment = area({
  "pay.notSetUp": [
    "Card payments aren't set up on this deployment (NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, a pk_test_ key). Your order is reserved for 24 hours.",
    "Kartenzahlungen sind auf dieser Installation nicht eingerichtet (NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, ein pk_test_-Schlüssel). Deine Bestellung ist 24 Stunden reserviert.",
  ],
  "pay.testCards": [
    "Test cards (demo shop, nothing is charged)",
    "Testkarten (Demo-Shop, nichts wird belastet)",
  ],
  "pay.anyDate": ["any future date, any CVC", "beliebiges künftiges Datum, beliebige CVC"],
  "pay.payingAs": ["Paying as {name} ({email})", "Du zahlst als {name} ({email})"],
  "pay.pay": ["Pay {amount}", "{amount} bezahlen"],
  "pay.buyFor": ["Buy for {amount}", "Für {amount} kaufen"],
  "pay.payWith": ["Pay with {wallet}", "Mit {wallet} bezahlen"],
  "pay.buyWith": ["Buy with {wallet}", "Mit {wallet} kaufen"],
  "pay.continueTo": ["Continue to {provider}", "Weiter zu {provider}"],
  "pay.failed": [
    "The payment didn't go through. Nothing was charged.",
    "Die Zahlung ist nicht durchgegangen. Es wurde nichts belastet.",
  ],
  "pay.couldntComplete": [
    "The payment couldn't be completed. Nothing was charged; please try again.",
    "Die Zahlung konnte nicht abgeschlossen werden. Es wurde nichts belastet; bitte versuch es erneut.",
  ],
  "pay.covered": [
    "Your gift cards cover the whole order: nothing is left to pay.",
    "Deine Gutscheine decken die ganze Bestellung: Es ist nichts mehr zu zahlen.",
  ],
  "pay.placeOrder": ["Place order", "Bestellung abschließen"],
  "pay.method": ["Payment method", "Zahlungsart"],
  "pay.savedExpires": ["Saved · expires {date}", "Gespeichert · gültig bis {date}"],
  "pay.saved": ["Saved", "Gespeichert"],
  "method.card": ["Card", "Karte"],
  "method.card.note": ["Visa, Mastercard, American Express", "Visa, Mastercard, American Express"],
  "method.paypal": ["PayPal", "PayPal"],
  "method.paypal.note": [
    "Approve the payment in your PayPal account",
    "Bestätige die Zahlung in deinem PayPal-Konto",
  ],
  "method.apple_pay": ["Apple Pay", "Apple Pay"],
  "method.apple_pay.note": [
    "Pay with a card in your Apple Wallet",
    "Mit einer Karte aus deiner Apple Wallet zahlen",
  ],
  "method.google_pay": ["Google Pay", "Google Pay"],
  "method.google_pay.note": [
    "Pay with a card in Google Wallet",
    "Mit einer Karte aus Google Wallet zahlen",
  ],
  "method.sepa_debit": ["SEPA Direct Debit", "SEPA-Lastschrift"],
  "method.sepa_debit.note": [
    "Debited from your bank account (Lastschrift)",
    "Wird von deinem Bankkonto abgebucht",
  ],
  "method.klarna": ["Klarna", "Klarna"],
  "method.klarna.note": [
    "Pay in 30 days or in 3 instalments",
    "In 30 Tagen oder in 3 Raten zahlen",
  ],
  "method.gift_card": ["Gift card", "Gutschein"],
  "method.gift_card.note": ["Paid in full with gift cards", "Vollständig mit Gutscheinen bezahlt"],
  "card.number": ["Card number", "Kartennummer"],
  "card.expiry": ["Expiry (MM / YY)", "Ablaufdatum (MM / JJ)"],
  "card.expiryPlaceholder": ["MM / YY", "MM / JJ"],
  "card.cvc": ["Security code", "Sicherheitscode"],
  "card.holder": ["Name on card", "Name auf der Karte"],
  "card.brand.unknown": ["Card", "Karte"],
  "sepa.iban": ["IBAN", "IBAN"],
  "sepa.holder": ["Account holder", "Kontoinhaber:in"],
  "sepa.accept": [
    "I accept the SEPA Direct Debit mandate",
    "Ich erteile das SEPA-Lastschriftmandat",
  ],
  "sepa.mandate": [
    "By accepting this mandate, you authorise Shelfwise (demo creditor ID DE98ZZZ09999999999) to send instructions to your bank to debit your account, and your bank to debit your account in accordance with those instructions. You are entitled to a refund from your bank under the terms of your agreement with it; a refund must be claimed within 8 weeks of the date your account was debited.",
    "Ich ermächtige Shelfwise (Demo-Gläubiger-ID DE98ZZZ09999999999), Zahlungen von meinem Konto mittels Lastschrift einzuziehen. Zugleich weise ich mein Kreditinstitut an, die von Shelfwise auf mein Konto gezogenen Lastschriften einzulösen. Hinweis: Ich kann innerhalb von acht Wochen, beginnend mit dem Belastungsdatum, die Erstattung des belasteten Betrages verlangen. Es gelten dabei die mit meinem Kreditinstitut vereinbarten Bedingungen.",
  ],
  "pay.redirectNote": [
    "You'll approve the payment on a {provider} page (simulated) and come back here.",
    "Du bestätigst die Zahlung auf einer {provider}-Seite (simuliert) und kommst dann hierher zurück.",
  ],
  "pay.saveCard": ["Save this card for next time", "Diese Karte fürs nächste Mal speichern"],
  "pay.saveAccount": ["Save this account for next time", "Dieses Konto fürs nächste Mal speichern"],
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

  // Shipping method
  "shipMethod.STANDARD": ["Standard (DHL)", "Standard (DHL)"],
  "shipMethod.EXPRESS": ["Express (DHL Express)", "Express (DHL Express)"],
  "shipMethod.days.STANDARD": ["2–4 working days", "2–4 Werktage"],
  "shipMethod.days.EXPRESS": ["next working day", "nächster Werktag"],
  "shipMethod.freeFrom": [" · free from {amount}", " · kostenlos ab {amount}"],

  // Pickup points
  "pickup.postNumber": ["Postnummer", "Postnummer"],
  "pickup.postNumberHint": [
    "Your DHL customer number (6–10 digits), from the DHL app or your Packstation card.",
    "Deine DHL-Kundennummer (6–10 Ziffern), aus der DHL-App oder von deiner Packstation-Karte.",
  ],
  "pickup.near": ["{label} near you", "{label} in deiner Nähe"],
  "pickup.demo": [
    "(demo locations, not real DHL data)",
    "(Demo-Standorte, keine echten DHL-Daten)",
  ],
  "pickup.enter": [
    "Enter a German postal code and town to see some.",
    "Gib eine deutsche Postleitzahl und einen Ort ein, um welche zu sehen.",
  ],
});
