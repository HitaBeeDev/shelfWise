import { area } from "../../define";

export const catalogSearchAuthors = area({
  // Authors
  "authorPage.notFound": ["Author not found", "Autor:in nicht gefunden"],
  "authorPage.description": [
    "Books by {name} in English and German.",
    "Bücher von {name} auf Englisch und Deutsch.",
  ],
  "authorPage.eyebrow": ["Author", "Autor:in"],
  "authorPage.otherBooks": ["Other books, newest first", "Weitere Bücher, neueste zuerst"],
  "authorPage.count.one": ["1 book in the shop", "1 Buch im Shop"],
  "authorPage.count.other": ["{count} books in the shop", "{count} Bücher im Shop"],
  "authorPage.empty": ["No books in stock right now", "Gerade keine Bücher vorrätig"],
  "authorPage.emptyHint": [
    "We don't have any books by {name} at the moment.",
    "Im Moment haben wir keine Bücher von {name}.",
  ],
  "authorPage.error": [
    "Couldn't load this author",
    "Diese Autorin oder dieser Autor konnte nicht geladen werden",
  ],
  "authorPage.portrait": ["Portrait of {name}", "Porträt von {name}"],
  "authorPage.photo": ["Photo", "Foto"],
  "authorPage.via": [", via ", ", über "],
  "follow.unfollow": ["Unfollow {name}", "{name} nicht mehr folgen"],
  "follow.follow": ["Follow {name}", "{name} folgen"],
  "follow.signIn": ["Sign in to follow {name}", "Melde dich an, um {name} zu folgen"],
  "follow.following": ["Following", "Folge ich"],
  "follow.button": ["Follow", "Folgen"],
  "follow.willEmail": [
    "We'll email you when a new book of theirs arrives.",
    "Wir schreiben dir, wenn ein neues Buch erscheint.",
  ],
  "follow.getEmail": [
    "Get an email when a new book of theirs arrives.",
    "Erhalte eine E-Mail, wenn ein neues Buch erscheint.",
  ],
});
