import { area } from "../../define";

export const bookReviews = area({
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
