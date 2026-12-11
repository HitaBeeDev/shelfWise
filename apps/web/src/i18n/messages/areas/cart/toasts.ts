import { area } from "../../define";

export const cartToasts = area({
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
