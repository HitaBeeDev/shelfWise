import { area } from "../../define";

export const shopWishlist = area({
  // Wishlist
  "wishlist.addAll.all": ["Add all to cart · {total}", "Alle in den Warenkorb · {total}"],
  "wishlist.addAll.notBought": [
    "Add {count} not yet bought to cart · {total}",
    "{count} noch nicht gekaufte in den Warenkorb · {total}",
  ],
  "wishlist.addAll.inStock": [
    "Add {count} in stock to cart · {total}",
    "{count} vorrätige in den Warenkorb · {total}",
  ],
  "gift.ownList": [
    "This is your list. If friends mark books as bought, you won't see it here, so the surprise holds.",
    "Das ist deine Liste. Wenn Freund:innen Bücher als gekauft markieren, siehst du es hier nicht, damit die Überraschung bleibt.",
  ],
  "gift.buying": [
    "Buying a gift? Mark it as bought so nobody gets it twice.",
    "Kaufst du ein Geschenk? Markiere es als gekauft, damit niemand es doppelt schenkt.",
  ],
  "gift.secret": [
    "Marks are secret: the owner of the list never sees what's bought or by whom.",
    "Markierungen sind geheim: Wem die Liste gehört, sieht nie, was gekauft ist oder von wem.",
  ],
  "gift.nameHint": [
    "Only others with this link see it, never the list's owner.",
    "Nur andere mit diesem Link sehen ihn, nie die Person, der die Liste gehört.",
  ],
  "gift.taken": ["{taken} of {total} already bought.", "{taken} von {total} schon gekauft."],
  "gift.youBought": ["You bought this", "Hast du gekauft"],
  "gift.boughtBy": ["Bought by {name}", "Gekauft von {name}"],
  "gift.alreadyBought": ["Already bought", "Schon gekauft"],
  "gift.iBought": ["I bought this", "Habe ich gekauft"],
  "gift.yourName": ["Your name for the others (optional)", "Dein Name für die anderen (optional)"],
  "gift.mark": ["Mark as bought", "Als gekauft markieren"],
  "save.signIn": [
    "Sign in to save it to your wishlist",
    "Melde dich an, um es auf deine Merkliste zu setzen",
  ],
  "save.savedAny": ["Saved in any format", "In jedem Format gemerkt"],
  "save.saved": ["Saved", "Gemerkt"],
  "save.toList": [" to “{name}”", " auf „{name}“"],
  "save.edition": ["Save this edition", "Diese Ausgabe merken"],
  "save.save": ["Save to wishlist", "Auf die Merkliste"],
  "save.short": ["Save", "Merken"],
  "save.anyHint": [
    "Paperback or hardcover: we show whichever is available and cheapest",
    "Taschenbuch oder gebunden: Wir zeigen, was lieferbar und am günstigsten ist",
  ],
  "save.any": ["Save in any format", "In jedem Format merken"],
  "heart.remove": ["Remove {title} from your wishlist", "{title} von deiner Merkliste entfernen"],
  "heart.add": ["Add {title} to your wishlist", "{title} auf deine Merkliste setzen"],
  "heart.signIn": [
    "Sign in to add {title} to your wishlist",
    "Melde dich an, um {title} auf deine Merkliste zu setzen",
  ],
  "heart.on": ["On your wishlist", "Auf deiner Merkliste"],
  "heart.addShort": ["Add to wishlist", "Auf die Merkliste"],

  // Gift message
  "giftMessage.check": ["Check the message", "Prüfe die Nachricht"],
  "giftMessage.label": ["Message for the card", "Nachricht für die Karte"],
  "giftMessage.optional": ["(optional)", "(optional)"],
  "giftMessage.placeholder": [
    "Happy birthday! Love, Ada",
    "Alles Gute zum Geburtstag! Liebe Grüße, Ada",
  ],
  "giftMessage.tooMany": ["{count} too many", "{count} zu viel"],
  "giftMessage.left": ["{count} characters left", "Noch {count} Zeichen"],
  "giftNote.wrapped": ["Gift-wrapped", "Als Geschenk verpackt"],
  "giftNote.card": ["Card message: ", "Kartentext: "],
});
