import { area } from "../define";

/** Checkout, payment and the order confirmation. */
export const checkout = area({
  // Pages
  "checkoutPage.title": ["Checkout", "Kasse"],
  "checkoutPage.kicker": ["Checkout", "Kasse"],
  "checkoutPage.chapter": ["The final chapter", "Das letzte Kapitel"],
  "checkoutPage.almost": ["Almost", "Fast"],
  "checkoutPage.yours": ["yours", "deins"],
  "checkoutPage.backToBag": ["Back to bag", "Zurück zum Warenkorb"],
  "step.nav.contact": ["Contact", "Kontakt"],
  "step.nav.address": ["Address", "Adresse"],
  "step.nav.delivery": ["Delivery", "Versand"],
  "step.nav.review": ["Review", "Prüfen"],
  "step.nav.payment": ["Payment", "Zahlung"],
  "step.contactTitle": ["Contact details", "Kontaktdaten"],
  "step.contactLead": [
    "Where your order confirmation goes.",
    "Wohin deine Bestellbestätigung geht.",
  ],
  "step.contactLeadUser": [
    "Your account's email, already filled in. Change it for this order if you like.",
    "Die E-Mail deines Kontos ist schon eingetragen. Für diese Bestellung kannst du sie ändern.",
  ],
  "step.addressTitle": ["Delivery address", "Lieferadresse"],
  "step.addressLead": [
    "Where the books go, and who's billed.",
    "Wohin die Bücher gehen und an wen die Rechnung.",
  ],
  "step.fictional": [
    "Portfolio demo — please use fictional address details.",
    "Portfolio-Demo – bitte nur erfundene Adressdaten verwenden.",
  ],
  "step.deliveryTitle": ["Delivery", "Versand"],
  "step.deliveryLead": [
    "How it travels. Simulated: no books are actually sent.",
    "Wie es reist. Simuliert: Es werden keine Bücher verschickt.",
  ],
  "step.reviewTitle": ["Review your order", "Bestellung prüfen"],
  "step.reviewLead": [
    "Everything once more before you order.",
    "Alles noch einmal, bevor du bestellst.",
  ],
  "step.paymentTitle": ["Payment", "Zahlung"],
  "form.continueTo": ["Continue to {step}", "Weiter zu {step}"],
  "review.simulated": ["simulated", "simuliert"],
  "orderSummary.books.one": ["{count} book", "{count} Buch"],
  "orderSummary.books.other": ["{count} books", "{count} Bücher"],
  "orderSummary.qty": ["Qty {count}", "Menge {count}"],
  "orderSummary.updating": ["Updating the total…", "Summe wird aktualisiert…"],
  "codes.addPromo": ["Add promo code", "Aktionscode hinzufügen"],
  "codes.useGiftCard": ["Use a gift card", "Gutschein einlösen"],
  "payPage.title": ["Complete your payment", "Zahlung abschließen"],
  "payPage.lead": [
    "Your order is reserved. Try again, or choose another way to pay.",
    "Deine Bestellung ist reserviert. Versuch es erneut oder wähle eine andere Zahlungsart.",
  ],
  "payPage.noOrder": [
    "We couldn't find an order number in this link.",
    "In diesem Link haben wir keine Bestellnummer gefunden.",
  ],
  "confirmationPage.title": ["Thank you", "Danke"],

  // View guards
  "checkout.cartError": ["Couldn't load your cart", "Dein Warenkorb konnte nicht geladen werden"],
  "checkout.empty": ["Your cart is empty", "Dein Warenkorb ist leer"],
  "checkout.emptyHint": [
    "Add a book before checking out.",
    "Leg ein Buch in den Warenkorb, bevor du zur Kasse gehst.",
  ],
  "checkout.browse": ["Browse books", "Bücher ansehen"],
  "checkout.soldOut": [
    "Something in your cart sold out",
    "Etwas in deinem Warenkorb ist ausverkauft",
  ],
  "checkout.soldOutHint": [
    "Remove the sold-out book from your cart, then come back to check out.",
    "Entferne das ausverkaufte Buch aus dem Warenkorb und komm dann zur Kasse zurück.",
  ],
  "checkout.backToCart": ["Back to cart", "Zurück zum Warenkorb"],

  // Steps
  "step.done": ["(done)", "(erledigt)"],
  "step.edit": ["Edit", "Bearbeiten"],
  "step.email": ["Email", "E-Mail"],
  "step.addresses": ["Addresses", "Adressen"],
  "step.shippingAddress": ["Shipping address", "Lieferadresse"],
  "step.shippingMethod": ["Shipping method", "Versandart"],
  "step.review": ["Review", "Prüfen"],
  "step.reviewOrder": ["Review and order", "Prüfen und bestellen"],
  "step.payment": ["Payment", "Zahlung"],
  "progress.step": ["Step {current} of {total}", "Schritt {current} von {total}"],
  "progress.label": ["Checkout progress", "Fortschritt an der Kasse"],

  // Form
  "form.label": ["Checkout", "Kasse"],
  "form.emailHint": [
    "For your order confirmation and shipping updates.",
    "Für deine Bestellbestätigung und Versandinfos.",
  ],
  "form.continue": ["Continue", "Weiter"],
  "form.noteForDriver": ["Note for the driver: {note}", "Hinweis für den Zusteller: {note}"],
  "form.billing": ["Billing:", "Rechnung:"],
  "form.billingSame": ["Billing address: the same", "Rechnungsadresse: dieselbe"],
  "form.deliverTo": ["Deliver to", "Liefern an"],
  "mode.HOME": ["My address", "Meine Adresse"],
  "mode.HOME.hint": ["Home or work", "Zuhause oder Arbeit"],
  "mode.PACKSTATION": ["DHL Packstation", "DHL Packstation"],
  "mode.PACKSTATION.hint": ["Pick up 24/7 from a locker", "Rund um die Uhr am Automaten abholen"],
  "mode.POSTFILIALE": ["DHL Postfiliale", "DHL Postfiliale"],
  "mode.POSTFILIALE.hint": [
    "Pick up at a post office or shop",
    "In einer Postfiliale oder einem Shop abholen",
  ],
  "form.deliveryNote": ["Delivery instructions (optional)", "Lieferhinweise (optional)"],
  "form.deliveryNoteHint": [
    "For the driver, e.g. “leave it with the neighbour at no. 5”. Up to {max} characters.",
    "Für den Zusteller, z. B. „bitte beim Nachbarn in Nr. 5 abgeben“. Bis zu {max} Zeichen.",
  ],
  "form.separateBilling": ["Bill to a different address", "Rechnung an eine andere Adresse"],
  "form.separateBillingHint": [
    "For example when the books are a gift sent to someone else.",
    "Zum Beispiel, wenn die Bücher ein Geschenk für jemand anderen sind.",
  ],
  "form.billingAddress": ["Billing address", "Rechnungsadresse"],
  "form.expressNot": [
    "Not to a {point}: DHL Express delivers to doors only",
    "Nicht an eine {point}: DHL Express liefert nur an die Haustür",
  ],
  "form.pickUpAt": ["Pick up at ({point})", "Abholen in ({point})"],
  "form.noteForDriverTerm": ["Note for the driver", "Hinweis für den Zusteller"],
  "form.same": ["The same", "Dieselbe"],
  "form.shipping": ["Shipping", "Versand"],
  "review.arrives": ["Arrives", "Lieferung"],
  "review.paymentNext": [
    "{amount}, paid in the next step with the method you choose there. Nothing is charged before you confirm.",
    "{amount}, bezahlt im nächsten Schritt mit der Zahlungsart deiner Wahl. Belastet wird erst, wenn du dort bestätigst.",
  ],
  "review.paymentGiftCards": ["{amount} from your gift cards", "{amount} von deinen Gutscheinen"],
  "review.paymentCovered": [
    "Nothing more to pay: your gift cards cover the order.",
    "Nichts mehr zu zahlen: Deine Gutscheine decken die Bestellung.",
  ],
  "review.confirmationTo": ["Confirmation to", "Bestätigung an"],
  "form.withdrawal": ["Your right of withdrawal (Widerrufsrecht)", "Dein Widerrufsrecht"],
  "form.preparing": ["Preparing payment…", "Zahlung wird vorbereitet…"],
  "form.buyNow": ["Buy now", "Zahlungspflichtig bestellen"],
  "form.buyNowNote": [
    "“Buy now” places a binding order you pay for (zahlungspflichtig bestellen); you enter your payment details in the next step. Prices include 7% VAT.",
    "„Zahlungspflichtig bestellen“ gibt eine verbindliche Bestellung auf; deine Zahlungsdaten gibst du im nächsten Schritt ein. Alle Preise inkl. 7 % MwSt.",
  ],
  "form.saveAddressFailed": [
    "Couldn't save the address",
    "Die Adresse konnte nicht gespeichert werden",
  ],
  "method.STANDARD": ["Standard shipping", "Standardversand"],
  "method.EXPRESS": ["Express shipping", "Expressversand"],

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
  "offer.created": ["Account created", "Konto erstellt"],
  "offer.sent": [
    "We sent a link to <b>{email}</b>. Once you confirm your email, this order appears under <link>your orders</link>.",
    "Wir haben einen Link an <b>{email}</b> geschickt. Sobald du deine E-Mail bestätigst, erscheint diese Bestellung unter <link>deinen Bestellungen</link>.",
  ],
  "offer.title": ["Save your details for next time?", "Deine Daten fürs nächste Mal speichern?"],
  "offer.body": [
    "Choose a password and we'll create an account: order history, faster checkout, and this order in your account once you confirm your email. Optional.",
    "Wähle ein Passwort und wir legen ein Konto an: Bestellverlauf, schnellerer Checkout und diese Bestellung in deinem Konto, sobald du deine E-Mail bestätigst. Freiwillig.",
  ],
  "offer.passwordHint": ["At least 8 characters.", "Mindestens 8 Zeichen."],
  "offer.taken": [
    "Already have an account? <link>Sign in instead</link>. Your order is linked to that email either way.",
    "Du hast schon ein Konto? <link>Melde dich stattdessen an</link>. Deine Bestellung ist so oder so mit dieser E-Mail verknüpft.",
  ],
  "offer.create": ["Create account", "Konto erstellen"],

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
  "next.addressGuest": [
    "The payment is taken. Need a different address? Write to us before it's packed.",
    "Die Zahlung ist eingezogen. Andere Adresse? Schreib uns, bevor gepackt wird.",
  ],
  "next.withdraw": [
    "After delivery you have {days} days to send the books back.",
    "Nach der Lieferung hast du {days} Tage, um die Bücher zurückzuschicken.",
  ],
  "next.manage": ["Go to your order", "Zur Bestellung"],
  "next.contact": ["Contact us about this order", "Schreib uns zu dieser Bestellung"],
  "confirm.books": ["Your books", "Deine Bücher"],

  // Summary
  "orderSummary.label": ["Your order", "Deine Bestellung"],
  "orderSummary.show": ["Show order summary", "Bestellübersicht anzeigen"],
  "orderSummary.hide": ["Hide order summary", "Bestellübersicht ausblenden"],
  "orderSummary.discount": ["Shipping discount", "Versandrabatt"],
  "orderSummary.giftCards": ["Paid with gift cards", "Mit Gutscheinen bezahlt"],
  "orderSummary.due": ["To pay now", "Jetzt zu zahlen"],
  "orderSummary.editCart": ["Edit cart", "Warenkorb bearbeiten"],

  // Payment notice
  "notice.label": ["Test payments only", "Nur Testzahlungen"],
  "notice.demo": ["This is a demo shop.", "Das ist ein Demo-Shop."],
  "notice.simulated": [
    "Payments are simulated: no real money moves and no books are shipped.",
    "Zahlungen sind simuliert: Es fließt kein echtes Geld und es werden keine Bücher verschickt.",
  ],
  "notice.stripe": [
    "Payments run in Stripe test mode: no real money moves and no books are shipped.",
    "Zahlungen laufen im Stripe-Testmodus: Es fließt kein echtes Geld und es werden keine Bücher verschickt.",
  ],
  "notice.card": [
    "Pay with the test card <card>4242 4242 4242 4242</card>, any future expiry date and any CVC",
    "Zahl mit der Testkarte <card>4242 4242 4242 4242</card>, einem beliebigen künftigen Ablaufdatum und beliebiger CVC",
  ],
  "notice.demoMore": [
    ", or try PayPal, a wallet, SEPA or Klarna.",
    ", oder probier PayPal, eine Wallet, SEPA oder Klarna.",
  ],
});
