import { area } from "../../define";

export const cartGeneral = area({
  "cartPage.title": ["Your cart", "Dein Warenkorb"],
  "cartPage.loading": ["Loading your cart…", "Dein Warenkorb wird geladen…"],
  "cartPage.error": ["Couldn't load your cart", "Dein Warenkorb konnte nicht geladen werden"],
  // The cart drawer: its masthead, the empty shelf and the foot.
  "cartDrawer.kicker": ["Your next chapter", "Dein nächstes Kapitel"],
  "cartDrawer.your": ["Your", "Dein"],
  "cartDrawer.cart": ["cart", "Warenkorb"],
  "cartDrawer.count": ["{count} in your cart", "{count} im Warenkorb"],
  "cartDrawer.empty": ["An empty shelf.", "Ein leeres Regal."],
  "cartDrawer.emptyHint": [
    "Every good story starts somewhere. Find the book that starts yours.",
    "Jede gute Geschichte fängt irgendwo an. Finde das Buch, mit dem deine beginnt.",
  ],
  "cartDrawer.explore": ["Explore the bookshop", "Zum Buchladen"],
  "cartDrawer.continue": ["Continue browsing", "Weiter stöbern"],
  "cartDrawer.demo": [
    "Portfolio demonstration · No real orders",
    "Portfolio-Demo · Keine echten Bestellungen",
  ],
  "cartPage.empty": ["Your cart is empty", "Dein Warenkorb ist leer"],
  "cartPage.emptyHint": [
    "Describe a book you'd like and we'll find it, or browse the shelves.",
    "Beschreib ein Buch, das du möchtest, und wir finden es, oder stöbere in den Regalen.",
  ],
  "cartPage.browse": ["Browse books", "Bücher ansehen"],
  "cartPage.lines": ["Books in your cart", "Bücher in deinem Warenkorb"],
  "cartPage.summary": ["Order summary", "Bestellübersicht"],
  "cartPage.savedCount": ["{count} saved for later", "{count} für später gemerkt"],

  // Changes
  "changes.soldOut.one": ["1 book has sold out", "1 Buch ist ausverkauft"],
  "changes.soldOut.other": ["{count} books have sold out", "{count} Bücher sind ausverkauft"],
  "changes.changed.one": [
    "1 book has a new price or quantity",
    "1 Buch hat einen neuen Preis oder eine neue Menge",
  ],
  "changes.changed.other": [
    "{count} books have a new price or quantity",
    "{count} Bücher haben einen neuen Preis oder eine neue Menge",
  ],
  "changes.since": ["Since you added them, {parts}.", "Seit du sie hinzugefügt hast: {parts}."],
  "changes.check": [
    "Check the highlighted books below.",
    "Sieh dir die markierten Bücher unten an.",
  ],

  // Line
  "line.notice.OUT_OF_STOCK": [
    "Sold out since you added it. Remove it to check out.",
    "Seit du es hinzugefügt hast ausverkauft. Entferne es, um zur Kasse zu gehen.",
  ],
  "line.notice.QUANTITY_REDUCED": [
    "Only {stock} left, so we lowered the quantity to {quantity}.",
    "Nur noch {stock} da, deshalb haben wir die Menge auf {quantity} gesenkt.",
  ],
  "line.notice.PRICE_CHANGED": [
    "The publisher changed the price since you added it.",
    "Der Verlag hat den Preis geändert, seit du es hinzugefügt hast.",
  ],
  "line.notice.PRICE_CHANGED_FROM": [
    "The publisher changed the price: was {was}, now {now}.",
    "Der Verlag hat den Preis geändert: vorher {was}, jetzt {now}.",
  ],
  "line.each": ["{price} each", "je {price}"],
  "line.quantityOf": ["Quantity of {title}", "Menge von {title}"],
  "line.saveForLater": ["Save for later", "Für später merken"],
  "line.moveToWishlist": ["Move to wishlist", "Auf die Merkliste"],
  "line.moveToCart": ["Move to cart", "In den Warenkorb"],

  // Gift wrap on a line
  "lineGift.free": ["Gift wrap, free", "Geschenkverpackung, kostenlos"],
  "lineGift.wrap": ["Wrap as a gift", "Als Geschenk verpacken"],
  "lineGift.add": ["Add free gift wrap", "Kostenlose Geschenkverpackung hinzufügen"],
  "lineGift.for": [" for {title}", " für {title}"],
  "lineGift.from": [" from {title}", " von {title}"],
  "lineGift.editMessage": ["Edit message", "Nachricht bearbeiten"],
  "lineGift.addMessage": ["Add a message", "Nachricht hinzufügen"],
  "lineGift.remove": ["Remove gift wrap", "Geschenkverpackung entfernen"],
});
