import { area } from "../../define";

export const paymentGeneral = area({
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
});
