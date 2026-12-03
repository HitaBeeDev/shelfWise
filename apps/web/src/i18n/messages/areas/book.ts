import { area } from "../define";

/** The book page and its parts (components/shop/book, app/[lang]/(shop)/book). */
export const book = area({
  "bookPage.notFound": ["Book not found", "Buch nicht gefunden"],
  "bookPage.titleBy": ["{title} by {authors}", "{title} von {authors}"],
  "bookPage.breadcrumb": ["Breadcrumb", "Brotkrumennavigation"],
  "bookPage.by": ["by", "von"],
  "bookPage.translatedBy": ["Translated by", "Übersetzt von"],
  "bookPage.editedBy": ["Edited by", "Herausgegeben von"],
  "bookPage.coverFrom": ["Cover from", "Cover von"],
  "bookPage.outOfPrint": [
    "The publisher no longer prints this edition, so it won't be back.",
    "Der Verlag druckt diese Ausgabe nicht mehr, sie kommt also nicht wieder.",
  ],
  "bookPage.otherFormatMayBe": [
    " Another format below may still be available.",
    " Ein anderes Format weiter unten ist vielleicht noch lieferbar.",
  ],
  "bookPage.withdrawalTerms": ["Withdrawal terms", "Widerrufsbelehrung"],
  "bookPage.about": ["About this book", "Über dieses Buch"],
  "bookPage.details": ["Details", "Details"],
  "bookPage.similar": ["Books like this", "Ähnliche Bücher"],
  "bookPage.noSimilar": [
    "Nothing similar on the shelves right now.",
    "Gerade nichts Ähnliches in den Regalen.",
  ],
  "bookPage.error": ["Couldn't load this book", "Dieses Buch konnte nicht geladen werden"],
  "bookPage.errorSimilar": [
    "Couldn't load similar books",
    "Ähnliche Bücher konnten nicht geladen werden",
  ],
  "details.edition": ["Edition", "Ausgabe"],
  "edition.illustrated": ["Illustrated", "Illustriert"],
  "edition.annotated": ["Annotated", "Kommentiert"],
  "edition.largePrint": ["Large print", "Großdruck"],
  "edition.signed": ["Signed", "Signiert"],
  "edition.collectors": ["Collector's edition", "Sammlerausgabe"],
  "edition.anniversary": ["Anniversary edition", "Jubiläumsausgabe"],
  "edition.movieTieIn": ["Film tie-in", "Buch zum Film"],
  "details.size": ["Size", "Format (H × B × T)"],
  "details.weight": ["Weight", "Gewicht"],
  "details.readingAge": ["Reading age", "Lesealter"],
  "details.ages": ["Ages {age}+", "Ab {age} Jahren"],
  "details.format": ["Format", "Einband"],
  "details.pages": ["Pages", "Seiten"],
  "details.language": ["Language", "Sprache"],
  "details.publisher": ["Publisher", "Verlag"],
  "details.published": ["Published", "Erschienen"],
  "details.genre": ["Genre", "Genre"],
  "details.isbn": ["ISBN", "ISBN"],

  // Add to cart
  "addToCart.soldOut": ["Sold out", "Ausverkauft"],
  "addToCart.allCopies": [
    "That's all the copies we can sell you right now.",
    "Mehr Exemplare können wir dir gerade nicht verkaufen.",
  ],
  "addToCart.another": ["Add another copy", "Noch ein Exemplar hinzufügen"],
  "addToCart.asGift": ["Add to cart as a gift", "Als Geschenk in den Warenkorb"],
  "addToCart.add": ["Add to cart", "In den Warenkorb"],
  "buyBar.label": ["Buy this book", "Dieses Buch kaufen"],
  "addToCart.isGift": ["This is a gift", "Das ist ein Geschenk"],
  "addToCart.giftSummary": ["Send as a gift", "Als Geschenk verschicken"],
  "addToCart.giftSummaryHint": ["free wrap, card message", "kostenlose Verpackung, Karte"],
  "addToCart.giftOn": ["gift wrap on", "Geschenkverpackung an"],
  "addToCart.giftHint": [
    "Free gift wrap for every copy, with a card if you write a message.",
    "Kostenlose Geschenkverpackung für jedes Exemplar, mit Karte, wenn du eine Nachricht schreibst.",
  ],
  "addToCart.inCart.one": [
    "1 copy already in your cart.",
    "1 Exemplar ist schon in deinem Warenkorb.",
  ],
  "addToCart.inCart.other": [
    "{count} copies already in your cart.",
    "{count} Exemplare sind schon in deinem Warenkorb.",
  ],

  // Awards
  "awards.winner": ["Winner of the ", "Gewinner: "],
  "awards.shortlisted": ["Shortlisted for the ", "Nominiert für: "],
  "awards.more": ["{count} more", "{count} weitere"],
  "awards.title": ["Awards", "Auszeichnungen"],
  "awards.won": ["Won", "Gewonnen"],
  "awards.nominated": ["Shortlisted / nominated", "Auf der Shortlist / nominiert"],
  "awards.from": ["From <link>Wikidata</link>.", "Quelle: <link>Wikidata</link>."],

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
  "delivery.options": ["Shipping options", "Versandoptionen"],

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

  // Reviews
  "reviews.title": ["Reviews", "Rezensionen"],
  "reviews.loading": ["Loading reviews…", "Rezensionen werden geladen…"],
  "reviews.outOf5": ["out of 5", "von 5"],
  "reviews.byStars": ["Ratings by stars", "Bewertungen nach Sternen"],
  "reviews.withStars": [" reviews with {stars} stars", " Rezensionen mit {stars} Sternen"],
  "reviews.error": ["Couldn't load reviews", "Rezensionen konnten nicht geladen werden"],
  "reviews.none": [
    "No reviews yet. Be the first to say what you thought.",
    "Noch keine Rezensionen. Schreib als Erste:r, wie du es fandest.",
  ],
  "reviews.verified": ["Verified purchase", "Verifizierter Kauf"],
  "reviews.more": ["Show more reviews", "Weitere Rezensionen anzeigen"],
  "reviews.signIn": [
    "<link>Sign in</link> to write a review of <cite>{title}</cite>.",
    "<link>Melde dich an</link>, um eine Rezension zu <cite>{title}</cite> zu schreiben.",
  ],
  "reviews.thanks": ["Thanks for your review!", "Danke für deine Rezension!"],
  "reviews.write": ["Write a review", "Rezension schreiben"],
  "reviews.yours": ["Your review", "Deine Rezension"],
  "reviews.hint": [
    "{min}–{max} characters. What did you like? Who would you give it to?",
    "{min}–{max} Zeichen. Was hat dir gefallen? Wem würdest du es schenken?",
  ],
  "reviews.post": ["Post review", "Rezension veröffentlichen"],

  // Series
  "series.companion": ["A companion book", "Ein Begleitbuch"],
  "series.companionBook": ["Companion book", "Begleitbuch"],
  "series.volume": ["Volume {n}", "Band {n}"],
  "series.boxSet": ["Volumes {numbers} in one box", "Bände {numbers} im Schuber"],
  "series.inThis": ["In this series", "In dieser Reihe"],
  "series.placeOf": ["{place} of <link>{name}</link>", "{place} von <link>{name}</link>"],
  "series.readNth": [
    " · read {nth} in <link>reading order</link>",
    " · in der <link>Lesereihenfolge</link> als {nth}",
  ],
  "series.volumesInShop.one": [" · 1 volume in the shop", " · 1 Band im Shop"],
  "series.volumesInShop.other": [" · {count} volumes in the shop", " · {count} Bände im Shop"],
  "series.before": ["Before", "Davor"],
  "series.next": ["Next", "Danach"],
  "series.readBefore": ["Read before", "Vorher lesen"],
  "series.readAfter": ["Read next", "Als Nächstes lesen"],

  // Table of contents
  "toc.title": ["Contents", "Inhalt"],
  "toc.entries.one": ["1 entry", "1 Eintrag"],
  "toc.entries.other": ["{count} entries", "{count} Einträge"],
  "toc.page": [", page ", ", Seite "],
});
