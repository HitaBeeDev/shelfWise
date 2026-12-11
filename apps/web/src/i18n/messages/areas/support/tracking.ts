import { area } from "../../define";

export const supportTracking = area({
  // Tracking
  "trackingPage.title": ["Track your parcel", "Sendung verfolgen"],
  "trackingPage.notFound": [
    "We couldn't find this parcel",
    "Dieses Paket haben wir nicht gefunden",
  ],
  "selfService.heading": ["Quick help", "Schnelle Hilfe"],
  "selfService.where.title": ["Track an order", "Bestellung verfolgen"],
  "selfService.where.text": [
    "See its status and follow the simulated parcel. Guests: the tracking number is in the shipping email.",
    "Sieh den Status und verfolge das simulierte Paket. Ohne Konto: Die Sendungsnummer steht in der Versand-E-Mail.",
  ],
  "selfService.return.title": ["Return a book", "Ein Buch zurückschicken"],
  "selfService.return.text": [
    "Open the order and choose “Return or report a problem”. You get a demo return label.",
    "Öffne die Bestellung und wähle „Zurücksenden oder Problem melden“. Du bekommst ein Demo-Rücksendeetikett.",
  ],
  "trackingPage.progress": ["Parcel progress", "Paketverlauf"],
  "trackingPage.estimated": ["Estimated delivery {date}", "Voraussichtliche Lieferung {date}"],
  "trackingPage.demo": [
    "Demo shop: this carrier is simulated and fast-forwarded. No parcel is on its way.",
    "Demo-Shop: Dieser Paketdienst ist simuliert und läuft im Zeitraffer. Es ist kein Paket unterwegs.",
  ],
  // Gift cards
  "giftPage.title": ["Gift cards", "Gutscheine"],
  "giftPage.description": [
    "Give a Shelfwise gift card by email, on the day you choose. Check a card's balance.",
    "Verschenke einen Shelfwise-Gutschein per E-Mail, an dem Tag, den du wählst. Prüfe das Guthaben einer Karte.",
  ],
  "giftPage.lead": [
    "Let them choose the book. A gift card arrives by email on the day you pick, and works on every book in the shop: it's a way to pay, so the fixed book prices stay as they are.",
    "Lass sie das Buch selbst aussuchen. Ein Gutschein kommt an dem Tag per E-Mail, den du wählst, und gilt für jedes Buch im Shop: Er ist ein Zahlungsmittel, die gebundenen Buchpreise bleiben also, wie sie sind.",
  ],
  // The balance dialog's heading.
  "giftPage.give": ["Give a", "Schenk eine"],
  "giftPage.story": ["good story", "gute Geschichte"],
  "giftPage.haveA": ["Already have", "Schon einen"],
  "giftPage.haveB": ["a gift card", "Gutschein"],
  "giftBalance.invalid": ["Invalid code", "Ungültiger Code"],
  "giftBalance.failed": [
    "Couldn't check the balance.",
    "Das Guthaben konnte nicht geprüft werden.",
  ],
  "giftBalance.code": ["Gift card code", "Gutscheincode"],
  "giftBalance.check": ["Check balance", "Guthaben prüfen"],
  "giftBalance.left": [
    "<b>{balance}</b> of {initial} left, valid until {date}",
    "<b>{balance}</b> von {initial} übrig, gültig bis {date}",
  ],
  "giftPreview.label": ["Gift card", "Gutschein"],
  "giftPreview.headA": ["One more", "Noch ein"],
  "giftPreview.headB": ["chapter", "Kapitel"],
  "giftPreview.for": ["For {name}", "Für {name}"],
  "giftPreview.from": ["From {name}", "Von {name}"],
  "giftPreview.someone": ["someone special", "einen besonderen Menschen"],
  "giftPreview.you": ["you", "dir"],
});
