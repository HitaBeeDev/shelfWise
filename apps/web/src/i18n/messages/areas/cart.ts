import { area } from "../define";

/** The cart page, the drawer and the cart's toasts. */
export const cart = area({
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

  // Summary
  "summary.subtotal.one": ["Subtotal (1 book)", "Zwischensumme (1 Buch)"],
  "summary.subtotal.other": ["Subtotal ({count} books)", "Zwischensumme ({count} Bücher)"],
  "summary.standardShipping": ["Standard shipping", "Standardversand"],
  "summary.estimatedTotal": ["Estimated total", "Voraussichtliche Summe"],
  "summary.vatIncluded": ["VAT included", "Enthaltene MwSt."],
  "summary.shippingNote": [
    "Same rates to Germany, Austria and Switzerland. Express ({express}) can be chosen at checkout.",
    "Gleiche Preise nach Deutschland, Österreich und in die Schweiz. Express ({express}) wählst du an der Kasse.",
  ],
  "summary.checkout": ["Go to checkout", "Zur Kasse"],
  "summary.removeSoldOut.one": [
    "Remove <link>the sold-out book</link> to check out.",
    "Entferne <link>das ausverkaufte Buch</link>, um zur Kasse zu gehen.",
  ],
  "summary.removeSoldOut.other": [
    "Remove <link>the sold-out books</link> to check out.",
    "Entferne <link>die ausverkauften Bücher</link>, um zur Kasse zu gehen.",
  ],
  "freeShipping.reached": ["Standard shipping is free.", "Der Standardversand ist kostenlos."],
  "freeShipping.more": [
    "<b>{amount}</b> more for free standard shipping.",
    "Noch <b>{amount}</b> bis zum kostenlosen Standardversand.",
  ],
  "freeShipping.label": [
    "Towards free standard shipping",
    "Fortschritt zum kostenlosen Standardversand",
  ],
  "freeShipping.reachedValue": [
    "Free standard shipping reached",
    "Kostenloser Standardversand erreicht",
  ],
  "freeShipping.value": ["{amount} of {threshold}", "{amount} von {threshold}"],

  // Saved for later
  "saved.title": ["Saved for later", "Für später gemerkt"],
  "saved.note": [
    "Not in your cart or its total. Prices as of now.",
    "Nicht im Warenkorb oder in der Summe. Preise von heute.",
  ],
  "saved.copies": [" · {count} copies", " · {count} Exemplare"],
  "saved.gift": [" · gift", " · Geschenk"],
  "saved.soldOut": [
    "Sold out for now. It stays here until it's back.",
    "Gerade ausverkauft. Es bleibt hier, bis es wieder da ist.",
  ],
  "saved.priceChanged": [
    "The publisher changed the price since you saved it: was {was}, now {now}.",
    "Der Verlag hat den Preis geändert, seit du es gemerkt hast: vorher {was}, jetzt {now}.",
  ],

  // Toasts
  "cartToast.undone": ["Your change was undone.", "Deine Änderung wurde rückgängig gemacht."],
  "cartToast.couldntAdd": ["Couldn't add to cart", "Konnte nicht in den Warenkorb gelegt werden"],
  "cartToast.couldntUpdate": [
    "Couldn't update your cart",
    "Dein Warenkorb konnte nicht aktualisiert werden",
  ],
  "cartToast.couldntGift": [
    "Couldn't change the gift options",
    "Die Geschenkoptionen konnten nicht geändert werden",
  ],
  "cartToast.couldntMove": ["Couldn't move the book", "Das Buch konnte nicht verschoben werden"],
  "cartToast.couldntWishlist": [
    "Couldn't move it to your wishlist",
    "Es konnte nicht auf deine Merkliste verschoben werden",
  ],
  "cartToast.couldntRemove": ["Couldn't remove the book", "Das Buch konnte nicht entfernt werden"],
  "cartToast.already": ["Already in your cart", "Schon in deinem Warenkorb"],
  "cartToast.allWeCan": [
    "{title} · {copies}, all we can sell you right now.",
    "{title} · {copies}, mehr können wir dir gerade nicht verkaufen.",
  ],
  "cartToast.addAnother": ["Add another", "Noch eins"],
  "cartToast.now": ["Now {copies} in your cart", "Jetzt {copies} in deinem Warenkorb"],
  "cartToast.addedGift": ["Added to cart as a gift", "Als Geschenk in den Warenkorb gelegt"],
  "cartToast.added": ["Added to cart", "In den Warenkorb gelegt"],
  "cartToast.wasAlready": [
    "{title} was already in your cart.",
    "{title} war schon in deinem Warenkorb.",
  ],
  "cartToast.wereAlready": [
    "{count} were already in your cart.",
    "{count} waren schon in deinem Warenkorb.",
  ],
  "cartToast.addedMany.one": ["Added 1 book to cart", "1 Buch in den Warenkorb gelegt"],
  "cartToast.addedMany.other": [
    "Added {count} books to cart",
    "{count} Bücher in den Warenkorb gelegt",
  ],
  "cartToast.removed": ["Removed from cart", "Aus dem Warenkorb entfernt"],
  "cartToast.saved": ["Saved for later", "Für später gemerkt"],
  "cartToast.moved": ["Moved to cart", "In den Warenkorb verschoben"],
  "cartToast.movedWishlist": ["Moved to your wishlist", "Auf deine Merkliste verschoben"],
  "cartToast.removedShort": ["Removed", "Entfernt"],
});
