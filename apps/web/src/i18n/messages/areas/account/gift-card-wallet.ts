import { area } from "../../define";

export const accountGiftCardWallet = area({
  // Gift card wallet
  "giftStatus.ACTIVE": ["Active", "Aktiv"],
  "giftStatus.SCHEDULED": ["Not yet active", "Noch nicht aktiv"],
  "giftStatus.USED_UP": ["Used up", "Aufgebraucht"],
  "giftStatus.EXPIRED": ["Expired", "Abgelaufen"],
  "wallet.added": ["Gift card added to your account", "Gutschein zu deinem Konto hinzugefügt"],
  "wallet.addFailed": ["Couldn't add the card.", "Der Gutschein konnte nicht hinzugefügt werden."],
  "wallet.invalid": ["Invalid code", "Ungültiger Code"],
  "wallet.error": [
    "Couldn't load your gift cards",
    "Deine Gutscheine konnten nicht geladen werden",
  ],
  "wallet.credit": ["Store credit", "Guthaben"],
  "wallet.creditHint": [
    "Tick “Use my store credit” at checkout. Credit pays the books and the shipping; it's a payment, so book prices stay fixed.",
    "Wähle an der Kasse „Mein Guthaben verwenden“. Guthaben bezahlt Bücher und Versand; es ist eine Zahlung, die Buchpreise bleiben also gebunden.",
  ],
  "wallet.add": ["Add a gift card", "Gutschein hinzufügen"],
  "wallet.addButton": ["Add", "Hinzufügen"],
  "wallet.card": ["Gift card •••• {last4}", "Gutschein •••• {last4}"],
  "wallet.left": [
    "{balance} of {initial} left · valid until {date}",
    "{balance} von {initial} übrig · gültig bis {date}",
  ],
  "wallet.none": [
    "No gift cards in your account yet. <link>Give one</link>.",
    "Noch keine Gutscheine in deinem Konto. <link>Verschenke einen</link>.",
  ],

  // Hidden suggestions
  "hidden.none": ["You haven't hidden any suggestions.", "Du hast keine Vorschläge ausgeblendet."],
  "hidden.one": ["1 book is marked “Not interested”.", "1 Buch ist mit „Kein Interesse“ markiert."],
  "hidden.other": [
    "{count} books are marked “Not interested”.",
    "{count} Bücher sind mit „Kein Interesse“ markiert.",
  ],
  "hidden.back": ["Suggestions are back", "Die Vorschläge sind zurück"],
  "hidden.show": ["Show them again", "Wieder anzeigen"],
  // Interests
  "interests.error": ["Couldn't load genres", "Genres konnten nicht geladen werden"],
  "interests.label": ["Your interests", "Deine Interessen"],
  "interests.all": ["All {genre}", "Alles aus {genre}"],
  "interests.none": [
    "Nothing picked: we go by what you buy and rate.",
    "Nichts gewählt: Wir richten uns nach dem, was du kaufst und bewertest.",
  ],
  "interests.count": ["{count} of {max} picked.", "{count} von {max} gewählt."],
  "interests.save": ["Save interests", "Interessen speichern"],
  "interests.undo": ["Undo changes", "Änderungen verwerfen"],
  "interests.saved": ["Interests saved", "Interessen gespeichert"],
  "interests.loading": ["Loading genres…", "Genres werden geladen…"],

  // Invoice
  "invoice.failed": [
    "The invoice couldn't be downloaded.",
    "Die Rechnung konnte nicht heruntergeladen werden.",
  ],
  "invoice.download": ["Download invoice (PDF)", "Rechnung herunterladen (PDF)"],
});
