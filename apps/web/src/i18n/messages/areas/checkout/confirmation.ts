import { area } from "../../define";

export const checkoutConfirmation = area({
  "confirm.backToCart": ["Back to your cart", "Zurück zum Warenkorb"],
  "confirm.paymentFailed.text": [
    "You haven't been charged. Your books are still in your cart.",
    "Dir wurde nichts berechnet. Deine Bücher sind noch im Warenkorb.",
  ],
  "confirm.expired.title": ["This order expired", "Diese Bestellung ist abgelaufen"],
  "confirm.expired.text": [
    "It wasn't paid within 24 hours, so nothing was charged.",
    "Sie wurde nicht innerhalb von 24 Stunden bezahlt, deshalb wurde nichts berechnet.",
  ],
  "confirm.cancelled.title": ["This order was cancelled", "Diese Bestellung wurde storniert"],
  "confirm.cancelled.text": [
    "You haven't been charged for it.",
    "Dir wurde dafür nichts berechnet.",
  ],
  "confirm.keepBrowsing": ["Keep browsing", "Weiter stöbern"],
  "confirm.notCompleted": ["Order not completed", "Bestellung nicht abgeschlossen"],
  "confirm.thankYou": ["Thank you", "Danke"],
  "confirm.wrong": ["Something went wrong", "Etwas ist schiefgelaufen"],
  "confirm.in": ["Your order is in", "Deine Bestellung ist eingegangen"],
  "confirm.number": ["Order number", "Bestellnummer"],
  "confirm.statusError": [
    "We couldn't check the payment status just now. Your order is safe; we'll email you as soon as the payment is confirmed.",
    "Wir konnten den Zahlungsstatus gerade nicht prüfen. Deine Bestellung ist sicher; wir schreiben dir, sobald die Zahlung bestätigt ist.",
  ],
  "confirm.tooLong": [
    "This is taking longer than usual. We'll email you as soon as your payment is confirmed.",
    "Das dauert länger als üblich. Wir schreiben dir, sobald deine Zahlung bestätigt ist.",
  ],
  // What happens next (confirmation page)
  "next.heading": ["What happens next", "Wie es weitergeht"],
  "next.state.done": ["done", "erledigt"],
  "next.state.current": ["in progress", "läuft"],
  "next.state.upcoming": ["still to come", "steht noch aus"],
  "next.placed": ["Order placed", "Bestellung aufgegeben"],
  "next.placedDetail": [
    "Your books are set aside for you.",
    "Deine Bücher sind für dich zurückgelegt.",
  ],
  "next.paying": ["Confirming the payment", "Zahlung wird bestätigt"],
  "next.payingDetail": [
    "Usually a few seconds. The confirmation email follows.",
    "Meist nur ein paar Sekunden. Die Bestätigungs-E-Mail folgt.",
  ],
  "next.paid": ["Payment received", "Zahlung erhalten"],
  "next.paidDetail": [
    "Your confirmation email is on its way.",
    "Deine Bestätigungs-E-Mail ist unterwegs.",
  ],
  "next.sent": ["Packed and sent", "Gepackt und verschickt"],
  "next.sentToday": [
    "Today. We email you the tracking number.",
    "Heute. Wir schicken dir die Sendungsnummer per E-Mail.",
  ],
  "next.sentOn": [
    "{date}. We email you the tracking number.",
    "{date}. Wir schicken dir die Sendungsnummer per E-Mail.",
  ],
  "next.sentUnknown": [
    "We email you the tracking number.",
    "Wir schicken dir die Sendungsnummer per E-Mail.",
  ],
  "next.arrives": ["Arrives", "Lieferung"],
  "next.arrivesUnknown": [
    "2–4 working days after it's sent with standard shipping, the next working day with express.",
    "2–4 Werktage nach dem Versand mit Standardversand, am nächsten Werktag mit Express.",
  ],
  "next.arrivesDetail": ["{range} with {method}.", "{range} per {method}."],
  "next.cancelOpen": ["Changed your mind?", "Doch anders entschieden?"],
  "next.cancelOpenText": [
    "You can cancel on the order page until the payment is taken, usually within minutes.",
    "Du kannst auf der Bestellseite stornieren, bis die Zahlung eingezogen ist, meist innerhalb weniger Minuten.",
  ],
  "next.cancelOpenGuest": [
    "Write to us right away: we can cancel until the payment is taken, usually within minutes.",
    "Schreib uns gleich: Wir können stornieren, bis die Zahlung eingezogen ist, meist innerhalb weniger Minuten.",
  ],
  "next.cancelClosed": ["Cancelling is closed", "Stornieren ist nicht mehr möglich"],
  "next.addressText": [
    "The payment is taken, but you can still change the address on the order page until it's packed.",
    "Die Zahlung ist eingezogen, aber die Adresse kannst du auf der Bestellseite noch ändern, bis gepackt wird.",
  ],
});
