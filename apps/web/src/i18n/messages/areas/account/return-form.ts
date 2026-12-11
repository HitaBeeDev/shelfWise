import { area } from "../../define";

export const accountReturnForm = area({
  // Return form
  "returnForm.error": ["Couldn't load the order", "Die Bestellung konnte nicht geladen werden"],
  "returnForm.photoFailed": [
    "That photo couldn't be read.",
    "Dieses Foto konnte nicht gelesen werden.",
  ],
  "returnForm.pickBook": ["Pick at least one book.", "Wähle mindestens ein Buch."],
  "returnForm.accepted": ["Return {number} accepted", "Rücksendung {number} angenommen"],
  "returnForm.labelOnPage": [
    "Your return label is on the order page.",
    "Dein Rücksendeetikett findest du auf der Bestellseite.",
  ],
  "returnForm.nothingBack": [
    "Nothing needs to go back; we'll be in touch.",
    "Es muss nichts zurückgeschickt werden; wir melden uns.",
  ],
  "returnForm.failed": [
    "The return couldn't be sent. Please try again.",
    "Die Rücksendung konnte nicht gesendet werden. Bitte versuch es erneut.",
  ],
  "returnForm.which": ["Which books?", "Welche Bücher?"],
  "returnForm.bought": ["{format} · bought {count}", "{format} · {count} gekauft"],
  "returnForm.howMany": ["How many of {title}", "Wie viele von {title}"],
  "returnForm.what": ["What happened?", "Was ist passiert?"],
  "returnForm.terms": [
    "You can withdraw within {withdrawal} days of delivery without giving a reason; problems with a book can be reported within {defect} days.",
    "Du kannst innerhalb von {withdrawal} Tagen nach der Lieferung ohne Angabe von Gründen widerrufen; Probleme mit einem Buch kannst du innerhalb von {defect} Tagen melden.",
  ],
  "returnForm.noShipBack": [
    " Nothing needs to be sent back for this one.",
    " Hier muss nichts zurückgeschickt werden.",
  ],
  "returnForm.more": ["Tell us more", "Erzähl uns mehr"],
  "returnForm.optional": ["(optional)", "(optional)"],
  "returnForm.photos": ["Photos", "Fotos"],
  "returnForm.photosHint": ["(optional, up to {max})", "(optional, bis zu {max})"],
  "returnForm.photo": ["Photo {n}", "Foto {n}"],
  "returnForm.removePhoto": ["Remove photo {n}", "Foto {n} entfernen"],
  "returnForm.like": ["What would you like?", "Was möchtest du?"],
  "returnForm.refund": ["My money back", "Mein Geld zurück"],
  "returnForm.replacement": ["A replacement copy", "Ein Ersatzexemplar"],
  "returnForm.send": ["Send request", "Anfrage senden"],
  "returnForm.back": ["Back to the order", "Zurück zur Bestellung"],

  // Shipments
  "shipments.parcels": ["Shipped in {count} parcels", "In {count} Paketen versendet"],
  "shipments.one": ["Shipment", "Sendung"],
  "shipments.parcel": ["Parcel {n} · ", "Paket {n} · "],
  "shipments.delivered": ["Delivered {date}", "Zugestellt am {date}"],
  "shipments.estimated": ["Estimated delivery {date}", "Voraussichtliche Lieferung {date}"],
  "shipments.history": ["Tracking history", "Sendungsverlauf"],
  "shipments.demo": [
    "Demo shop: the carrier is simulated and runs fast, so a parcel arrives within the hour.",
    "Demo-Shop: Der Paketdienst ist simuliert und läuft schnell, ein Paket kommt also innerhalb einer Stunde an.",
  ],

  // Support history
  "supportStatus.OPEN": ["Awaiting reply", "Wartet auf Antwort"],
  "supportStatus.ANSWERED": ["Answered", "Beantwortet"],
  "supportStatus.CLOSED": ["Closed", "Geschlossen"],
  "supportHistory.error": [
    "Couldn't load your requests",
    "Deine Anfragen konnten nicht geladen werden",
  ],
  "supportHistory.empty": ["No messages yet.", "Noch keine Nachrichten."],
  "supportHistory.emptyHint": [
    "Your support requests and replies will appear here.",
    "Deine Anfragen und die Antworten darauf erscheinen hier.",
  ],
  "inbox.title": ["Your messages", "Deine Nachrichten"],
  "inbox.demoNote": [
    "Portfolio demo — answers come from the demo's admin, not a real support team. Please do not include sensitive information.",
    "Portfolio-Demo – Antworten kommen vom Demo-Admin, nicht von einem echten Support-Team. Bitte keine sensiblen Daten angeben.",
  ],
  "inbox.filter.label": ["Filter messages", "Nachrichten filtern"],
  "inbox.filter.all": ["All messages", "Alle Nachrichten"],
  "inbox.you": ["You", "Du"],
  "inbox.noAnswer": ["No answer yet.", "Noch keine Antwort."],
  "inbox.images.one": ["1 image attached", "1 Bild angehängt"],
  "inbox.images.other": ["{count} images attached", "{count} Bilder angehängt"],
});
