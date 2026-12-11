import { area } from "../../define";

export const cartSummary = area({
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
});
