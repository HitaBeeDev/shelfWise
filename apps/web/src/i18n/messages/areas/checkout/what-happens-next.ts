import { area } from "../../define";

export const checkoutWhatHappensNext = area({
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
