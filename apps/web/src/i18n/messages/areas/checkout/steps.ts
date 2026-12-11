import { area } from "../../define";

export const checkoutSteps = area({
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
});
