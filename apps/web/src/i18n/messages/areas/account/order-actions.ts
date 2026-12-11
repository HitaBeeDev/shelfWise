import { area } from "../../define";

export const accountOrderActions = area({
  // Order actions
  "orderActions.cancelled": ["Order cancelled", "Bestellung storniert"],
  "orderActions.nothingCharged": ["Nothing was charged.", "Es wurde nichts belastet."],
  "orderActions.cancelFailed": [
    "Couldn't cancel the order",
    "Die Bestellung konnte nicht storniert werden",
  ],
  "orderActions.added": ["Added to your cart", "In deinen Warenkorb gelegt"],
  "orderActions.nothingAdded": ["Nothing could be added", "Es konnte nichts hinzugefügt werden"],
  "orderActions.addFailed": [
    "Couldn't add the books",
    "Die Bücher konnten nicht hinzugefügt werden",
  ],
  "orderActions.heading": ["What you can do", "Was du tun kannst"],
  "orderActions.buyAgain": ["Buy again", "Erneut kaufen"],
  "orderActions.changeAddress": ["Change address", "Adresse ändern"],
  "orderActions.cancel": ["Cancel order", "Bestellung stornieren"],
  "orderActions.return": ["Return or report a problem", "Zurücksenden oder Problem melden"],
  "orderActions.contact": [
    "Contact support about this order",
    "Support zu dieser Bestellung kontaktieren",
  ],
  "orderActions.cancelTitle": ["Cancel this order?", "Diese Bestellung stornieren?"],
  "orderActions.cancelBody": [
    "Every book on it is cancelled. You haven't been charged, and nothing will be.",
    "Alle Bücher darin werden storniert. Dir wurde nichts berechnet, und es wird auch nichts berechnet.",
  ],
  "orderActions.keep": ["Keep the order", "Bestellung behalten"],
  "orderActions.deliveryUpdated": ["Delivery details updated", "Lieferdetails aktualisiert"],
  "orderActions.changeDelivery": ["Change delivery details", "Lieferdetails ändern"],
  "orderActions.replacesPoint": [
    "A new address replaces the DHL pickup point: the parcel comes to your door.",
    "Eine neue Adresse ersetzt die DHL-Abholstelle: Das Paket kommt an deine Tür.",
  ],
  "orderActions.note": ["Note for the driver (optional)", "Hinweis für den Zusteller (optional)"],
  "orderActions.shipping": ["Shipping", "Versand"],
  "orderActions.standard": ["Standard", "Standard"],
  "orderActions.express": ["Express", "Express"],
  "orderActions.lineCancelled": ["“{title}” cancelled", "„{title}“ storniert"],
  "orderActions.totalUpdated": ["The total was updated.", "Die Summe wurde aktualisiert."],
  "orderActions.lineFailed": [
    "Couldn't cancel this book",
    "Dieses Buch konnte nicht storniert werden",
  ],
  "orderActions.cancelLine": ["Cancel this book", "Dieses Buch stornieren"],
  "orderActions.cancelLineTitle": ["Cancel “{title}”?", "„{title}“ stornieren?"],
  "orderActions.cancelLineBody": [
    "It leaves the order and the total goes down; the other books stay.",
    "Es wird aus der Bestellung entfernt und die Summe sinkt; die anderen Bücher bleiben.",
  ],
  "orderActions.keepIt": ["Keep it", "Behalten"],

  // Order detail
  "orderDetail.loading": ["Loading your order…", "Deine Bestellung wird geladen…"],
  "orderDetail.notFound": [
    "We couldn't find this order",
    "Diese Bestellung haben wir nicht gefunden",
  ],
  "orderDetail.notFoundHint": [
    "Check the order number, or find it in your list of orders.",
    "Prüfe die Bestellnummer oder such sie in deiner Bestellliste.",
  ],
  "orderDetail.error": ["Couldn't load this order", "Diese Bestellung konnte nicht geladen werden"],
  "orderDetail.back": ["← My orders", "← Meine Bestellungen"],
  "orderDetail.orderedOn": ["Ordered on {date}", "Bestellt am {date}"],
  "orderDetail.completePayment": ["Complete payment", "Zahlung abschließen"],
  "orderDetail.books": ["Books", "Bücher"],
  "orderDetail.cancelledBooks": ["Cancelled books", "Stornierte Bücher"],
  "orderDetail.cancelledOn": ["cancelled {date}", "storniert am {date}"],
  "orderDetail.discount": ["Shipping discount", "Versandrabatt"],
  "orderDetail.giftCards": ["Paid with gift cards", "Mit Gutscheinen bezahlt"],
  "orderDetail.paidWith": ["Paid with {method}", "Bezahlt mit {method}"],
  "orderDetail.pickUp": ["Pick up at a DHL {point}", "Abholung in einer DHL {point}"],
  "orderDetail.shippingTo": ["Shipping to", "Lieferung an"],
  "orderDetail.note": ["Note for the driver", "Hinweis für den Zusteller"],
  "orderDetail.billing": ["Billing address", "Rechnungsadresse"],
  "orderDetail.status": ["Status", "Status"],
});
