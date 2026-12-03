import { area } from "../define";

/** Personal shelves, wishlists and gift options. */
export const shop = area({
  // Personal shelves
  "personal.eyebrow": ["For you", "Für dich"],
  "personal.NEXT_IN_SERIES.title": ["Next in your series", "Weiter in deinen Reihen"],
  "personal.NEXT_IN_SERIES.description": [
    "The next book we have in series you've bought from.",
    "Das nächste Buch, das wir aus Reihen haben, aus denen du gekauft hast.",
  ],
  "personal.MORE_BY_AUTHORS.title": [
    "More by authors you bought",
    "Mehr von Autor:innen, die du gekauft hast",
  ],
  "personal.MORE_BY_AUTHORS.description": [
    "Other books by writers already on your shelf.",
    "Weitere Bücher von Autor:innen, die schon in deinem Regal stehen.",
  ],
  "personal.SIMILAR_TO_VIEWED.title": ["Like what you looked at", "Wie das, was du angesehen hast"],
  "personal.SIMILAR_TO_VIEWED.description": [
    "Close to the books you opened recently.",
    "Ähnlich wie die Bücher, die du zuletzt geöffnet hast.",
  ],
  "personal.PICKED_FOR_YOU.title": ["Picked for you", "Für dich ausgesucht"],
  "personal.PICKED_FOR_YOU.description": [
    "From what you've bought, how you rated it and the genres you like.",
    "Nach dem, was du gekauft hast, wie du es bewertet hast und welche Genres du magst.",
  ],
  "personal.RECENTLY_VIEWED.title": ["Recently viewed", "Zuletzt angesehen"],
  "personal.RECENTLY_VIEWED.description": [
    "The books you opened, newest first.",
    "Die Bücher, die du geöffnet hast, neueste zuerst.",
  ],
  "personal.reason.series": ["Book {position} of {series}", "Band {position} von {series}"],
  "personal.reason.author": ["By {name}", "Von {name}"],
  "personal.reason.viewed": ["Because you looked at {title}", "Weil du {title} angesehen hast"],
  "personal.reason.liked": ["Because you liked {title}", "Weil dir {title} gefallen hat"],
  "personal.reason.interest": ["Popular in {genre}", "Beliebt in {genre}"],
  "personal.consent": [
    "Want suggestions picked for you? With your OK we use what you buy, rate and open on Shelfwise. Nothing leaves the shop, and you can turn it off any time in Settings.",
    "Möchtest du Vorschläge, die zu dir passen? Mit deinem OK nutzen wir, was du bei Shelfwise kaufst, bewertest und öffnest. Nichts verlässt den Shop, und du kannst es jederzeit in den Einstellungen ausschalten.",
  ],
  "personal.optIn.title": ["A little more personal.", "Ein bisschen persönlicher."],
  "personal.optIn.account": [
    "Want to see the books you opened, and more like them? We can remember them on your account, on every device.",
    "Möchtest du die Bücher sehen, die du geöffnet hast, und mehr davon? Wir können sie in deinem Konto merken, auf jedem Gerät.",
  ],
  "personal.optIn.browser": [
    "Want to see the books you opened, and more like them? We can remember them in this browser only.",
    "Möchtest du die Bücher sehen, die du geöffnet hast, und mehr davon? Wir können sie nur in diesem Browser merken.",
  ],
  "personal.switch": ["Personalised suggestions", "Persönliche Vorschläge"],
  "personal.remember": ["Remember books I look at", "Angesehene Bücher merken"],
  "personal.clear": ["Clear history", "Verlauf löschen"],
  "personal.hidden": [
    "<b>{title}</b> won't be suggested again.",
    "<b>{title}</b> wird nicht mehr vorgeschlagen.",
  ],
  "personal.notInterested": ["Not interested", "Kein Interesse"],
  "personal.notInterestedIn": ["Not interested in {title}", "Kein Interesse an {title}"],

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
  // Toasts from the wishlist, gift-claim, follow and bookshelf hooks
  "wishToast.defaultName": ["Wishlist", "Merkliste"],
  "wishToast.addFailed": [
    "Couldn't add it to your wishlist",
    "Konnte nicht auf deine Merkliste gesetzt werden",
  ],
  "wishToast.removeFailed": [
    "Couldn't remove it from your wishlist",
    "Konnte nicht von deiner Merkliste entfernt werden",
  ],
  "wishToast.createFailed": ["Couldn't create the list", "Die Liste konnte nicht erstellt werden"],
  "wishToast.changeFailed": ["Couldn't change the list", "Die Liste konnte nicht geändert werden"],
  "wishToast.deleteFailed": ["Couldn't delete the list", "Die Liste konnte nicht gelöscht werden"],
  "wishToast.bookFailed": ["Couldn't change that book", "Das Buch konnte nicht geändert werden"],
  "wishToast.listRemoveFailed": [
    "Couldn't remove it from the list",
    "Konnte nicht von der Liste entfernt werden",
  ],
  "claimToast.marked": ["Marked as bought", "Als gekauft markiert"],
  "claimToast.markedHint": ["Others with the link will see it.", "Andere mit dem Link sehen es."],
  "claimToast.markFailed": ["Couldn't mark it", "Konnte nicht markiert werden"],
  "claimToast.undoFailed": ["Couldn't undo it", "Konnte nicht rückgängig gemacht werden"],
  "followToast.followFailed": ["Couldn't follow this author", "Folgen hat nicht geklappt"],
  "followToast.unfollowFailed": ["Couldn't unfollow this author", "Entfolgen hat nicht geklappt"],
  "shelfToast.addFailed": [
    "Couldn't add it to your shelf",
    "Konnte nicht in dein Regal gestellt werden",
  ],
  "shelfToast.saveFailed": ["Couldn't save that", "Konnte nicht gespeichert werden"],
  "shelfToast.removeFailed": ["Couldn't remove it", "Konnte nicht entfernt werden"],
  "shelfToast.goalFailed": ["Couldn't save your goal", "Dein Ziel konnte nicht gespeichert werden"],
  "shelfToast.importStopped": ["The import stopped", "Der Import wurde abgebrochen"],
});
