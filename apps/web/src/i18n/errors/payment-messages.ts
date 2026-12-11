/** Demo payments (packages/shared/src/schemas/payment.ts). */
export const PAYMENT_MESSAGES: Record<string, string> = {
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
};
