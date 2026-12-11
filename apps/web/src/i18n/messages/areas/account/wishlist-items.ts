import { area } from "../../define";

export const accountWishlistItems = area({
  // Wishlist items
  "wishItem.added": ["Added {date}", "Hinzugefügt am {date}"],
  "wishItem.which": ["Which edition of {title}", "Welche Ausgabe von {title}"],
  "wishItem.this": ["This edition only", "Nur diese Ausgabe"],
  "wishItem.any": ["Any format", "Jedes Format"],
  "wishItem.showing": [
    "Showing the best format now. Also: {others}",
    "Gerade das beste Format. Auch: {others}",
  ],
  "wishItem.soldOut": [" (sold out)", " (ausverkauft)"],
  "wishItem.noteFor": ["Note for {title}", "Notiz zu {title}"],
  "wishItem.addNote": ["Add a note", "Notiz hinzufügen"],
  "wishItem.moveLabel": [
    "Move {title} to another list",
    "{title} auf eine andere Liste verschieben",
  ],
  "wishItem.moveTo": ["Move to…", "Verschieben nach…"],
  "wishItem.remove": ["Remove {title} from {list}", "{title} von {list} entfernen"],

  // Wishlist lists
  "wishList.copied": ["Link copied", "Link kopiert"],
  "wishList.copyFailed": ["Couldn't copy the link", "Der Link konnte nicht kopiert werden"],
  "wishList.name": ["List name", "Listenname"],
  "wishList.rename": ["Rename", "Umbenennen"],
  "wishList.addAll": ["Add all to cart · {total}", "Alle in den Warenkorb · {total}"],
  "wishList.addInStock": [
    "Add {count} in stock to cart · {total}",
    "{count} vorrätige in den Warenkorb · {total}",
  ],
  "wishList.notify": [
    "Email me when a book here is back in stock or its price changes",
    "Schreib mir, wenn ein Buch hier wieder da ist oder sich sein Preis ändert",
  ],
  "wishList.notifyOn": [
    "One email per restock or price change, to your account's address.",
    "Eine E-Mail pro Wiederverfügbarkeit oder Preisänderung, an die Adresse deines Kontos.",
  ],
  "wishList.notifyOff": ["Off: no emails about this list.", "Aus: keine E-Mails zu dieser Liste."],
  "wishList.share": ["Share this list by link", "Diese Liste per Link teilen"],
  "wishList.shared": [
    "Anyone with the link can see this list, your notes and your first name. Turn sharing off to make the link stop working.",
    "Alle mit dem Link sehen diese Liste, deine Notizen und deinen Vornamen. Schalte das Teilen aus, damit der Link nicht mehr funktioniert.",
  ],
  "wishList.private": ["Private: only you can see it.", "Privat: Nur du siehst sie."],
  "wishList.shareLink": ["Share link", "Link zum Teilen"],
  "wishList.copy": ["Copy", "Kopieren"],
  "wishList.deleteConfirm.one": [
    "Delete “{name}” and its 1 book?",
    "„{name}“ und das 1 Buch darauf löschen?",
  ],
  "wishList.deleteConfirm.other": [
    "Delete “{name}” and its {count} books?",
    "„{name}“ und die {count} Bücher darauf löschen?",
  ],
  "wishList.delete": ["Delete list", "Liste löschen"],
  "wishList.empty": ["Nothing on this list yet", "Noch nichts auf dieser Liste"],
  "wishList.emptyMain": [
    "Tap the heart on a book to keep it here for later.",
    "Tipp auf das Herz bei einem Buch, um es hier für später zu merken.",
  ],
  "wishList.emptyOther": [
    "Use “Move to” on another list, or tap a heart and move the book here.",
    "Nutze „Verschieben nach“ auf einer anderen Liste, oder tipp auf ein Herz und verschieb das Buch hierher.",
  ],
  "wishView.error": [
    "Couldn't load your wishlists",
    "Deine Merklisten konnten nicht geladen werden",
  ],
  "wishView.lists": ["Your lists", "Deine Listen"],
  "wishView.shared": ["(shared)", "(geteilt)"],
  "wishView.placeholder": ["List name, e.g. Gifts for Tom", "Listenname, z. B. Geschenke für Tom"],
  "wishView.newName": ["New list name", "Name der neuen Liste"],
  "wishView.create": ["Create", "Erstellen"],
  "wishView.new": ["+ New list", "+ Neue Liste"],
});
