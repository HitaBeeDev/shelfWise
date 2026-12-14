import { area } from "../../define";

export const checkoutCodes = area({
  // Codes
  "codes.label": ["Promo code and gift cards", "Aktionscode und Gutscheine"],
  "codes.promo": ["Promo code", "Aktionscode"],
  "codes.promoPlaceholder": ["e.g. VERSANDFREI", "z. B. VERSANDFREI"],
  "codes.apply": ["Apply", "Einlösen"],
  "codes.promoNote": [
    "Codes take money off shipping only: book prices are fixed by law (Buchpreisbindung). One code per order.",
    "Codes gelten nur für den Versand: Buchpreise sind gesetzlich gebunden (Buchpreisbindung). Ein Code pro Bestellung.",
  ],
  "codes.giftCard": ["Gift card", "Gutschein"],
  "codes.applied": [
    "{amount} applied, {left} left on the card",
    "{amount} angerechnet, {left} Restguthaben",
  ],
  "codes.invalid": ["Invalid code", "Ungültiger Code"],
  "codes.atMost": [
    "At most {count} gift cards per order.",
    "Höchstens {count} Gutscheine pro Bestellung.",
  ],
  "codes.storeCredit": ["Use my store credit ({amount})", "Mein Guthaben verwenden ({amount})"],
  "codes.storeCreditHint": [
    "The gift cards in your account, the ones that expire first used first.",
    "Die Gutscheine in deinem Konto, die zuerst ablaufenden zuerst.",
  ],

  // Create account

  // Confirmation
  "confirm.failed.title": [
    "Your payment didn't go through",
    "Deine Zahlung ist nicht durchgegangen",
  ],
  "confirm.failed.text": [
    "You haven't been charged, and your order is still reserved. Try again or pay another way.",
    "Dir wurde nichts berechnet, und deine Bestellung ist noch reserviert. Versuch es erneut oder zahl anders.",
  ],
  "confirm.retry": ["Retry payment", "Zahlung wiederholen"],
  "confirm.tryAgain": ["Try again", "Erneut versuchen"],
  "confirm.processing.title": ["Confirming your payment…", "Deine Zahlung wird bestätigt…"],
  "confirm.processing.text": [
    "This usually takes a few seconds. You can leave this page; we'll email you.",
    "Das dauert meist nur ein paar Sekunden. Du kannst die Seite verlassen; wir schreiben dir.",
  ],
  "confirm.authorized.title": [
    "Payment approved, setting your books aside…",
    "Zahlung freigegeben, deine Bücher werden zurückgelegt…",
  ],
  "confirm.authorized.text": [
    "Your card is authorised. We charge it as soon as your books are reserved.",
    "Deine Karte ist autorisiert. Wir buchen ab, sobald deine Bücher reserviert sind.",
  ],
  "confirm.paid.title": ["Payment received. Thank you!", "Zahlung erhalten. Danke!"],
  "confirm.paid.sentTo": [
    "We've sent the confirmation to {email}.",
    "Wir haben die Bestätigung an {email} geschickt.",
  ],
  "confirm.paid.sent": [
    "We've sent you a confirmation email.",
    "Wir haben dir eine Bestätigung per E-Mail geschickt.",
  ],
  "confirm.soldOut.title": [
    "A book sold out just before your payment",
    "Ein Buch war kurz vor deiner Zahlung ausverkauft",
  ],
  "confirm.soldOut.text": [
    "We cancelled the order and released the payment: you were not charged.",
    "Wir haben die Bestellung storniert und die Zahlung freigegeben: Dir wurde nichts berechnet.",
  ],
});
