import { area } from "../../define";

export const checkoutPages = area({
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
});
