import { area } from "../../define";

export const bookCoverZoom = area({
  // Cover zoom
  "cover.enlarge": ["Enlarge the cover of {title}", "Cover von {title} vergrößern"],

  // Delivery estimate
  "delivery.orderBy": ["Order by {hour}:00 today", "Bestelle heute bis {hour}:00 Uhr"],
  "delivery.orderToday": ["Order today", "Bestelle heute"],
  "delivery.arrives": [
    "{order}, arrives <b>{range}</b> · demo",
    "{order}, Lieferung <b>{range}</b> · Demo",
  ],
  "delivery.express": ["Express: {range}", "Express: {range}"],

  // Press
  "press.title": ["From the press", "Pressestimmen"],
  "press.fullReview": [
    "(full review, opens in a new tab)",
    "(ganze Rezension, öffnet in einem neuen Tab)",
  ],

  // Notify me
  "notify.subscribed": [
    "We'll email you when it's back",
    "Wir schreiben dir, sobald es wieder da ist",
  ],
  "notify.unsubscribed": ["Okay, no email about this book", "Okay, keine E-Mail zu diesem Buch"],
  "notify.back": ["It's back in stock", "Es ist wieder da"],
  "notify.signIn": [
    "<link>Sign in</link> and we'll email you once when it's back in stock.",
    "<link>Melde dich an</link>, und wir schreiben dir einmal, sobald es wieder da ist.",
  ],
  "notify.willEmail": [
    "We'll email <b>{email}</b> once when it's back.",
    "Wir schreiben einmal an <b>{email}</b>, sobald es wieder da ist.",
  ],
  "notify.button": ["Email me when it's back", "Benachrichtige mich, wenn es wieder da ist"],
  "notify.checkFailed": [
    "Couldn't check whether you already asked. Asking again is fine.",
    "Wir konnten nicht prüfen, ob du schon gefragt hast. Nochmal fragen ist kein Problem.",
  ],

  // Other formats
  "formats.title": ["Formats", "Formate"],
  "formats.outOfPrint": ["out of print", "vergriffen"],
  "formats.unavailable": ["temporarily unavailable", "vorübergehend nicht lieferbar"],

  // Rating input
  "rating.1": ["Poor", "Schwach"],
  "rating.2": ["Not for me", "Nicht meins"],
  "rating.3": ["Good", "Gut"],
  "rating.4": ["Great", "Sehr gut"],
  "rating.5": ["Loved it", "Geliebt"],
  "rating.yours": ["Your rating", "Deine Bewertung"],
  "rating.stars.one": ["1 star, {label}", "1 Stern, {label}"],
  "rating.stars.other": ["{count} stars, {label}", "{count} Sterne, {label}"],

  // Read online
  "readOnline.full": ["Read it free", "Kostenlos lesen"],
  "readOnline.fullNote": [
    "Public domain · on the Internet Archive",
    "Gemeinfrei · im Internet Archive",
  ],
  "readOnline.borrow": ["Borrow it free", "Kostenlos ausleihen"],
  "readOnline.borrowNote": [
    "Free loan with an Internet Archive account",
    "Kostenlose Ausleihe mit einem Internet-Archive-Konto",
  ],
  "readOnline.label": [
    "{label}: {title} on the Internet Archive (opens in a new tab)",
    "{label}: {title} im Internet Archive (öffnet in einem neuen Tab)",
  ],
});
