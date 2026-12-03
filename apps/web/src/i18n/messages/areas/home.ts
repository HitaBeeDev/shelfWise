import { area } from "../define";

/** The home page (docs/DESIGN.md "Home page"). */
export const home = area({
  // ── Statement ──────────────────────────────────────────────────────────
  "home.statement.line1": ["Read", "Lies"],
  "home.statement.line2": ["differently", "anders"],
  "home.statement.kicker": ["English & German books", "Deutsche & englische Bücher"],
  "home.statement.inStock": ["{count} in stock", "{count} vorrätig"],
  // Open Library's count for recent books (D11), rounded down: it varies between requests.
  "home.statement.liveBooks": [
    "Over {count} recent books, live from Open Library",
    "Über {count} aktuelle Bücher, live von Open Library",
  ],
  "home.statement.lead": [
    "Search by title, author or ISBN, or just describe the book you're in the mood for.",
    "Such nach Titel, Autor:in oder ISBN – oder beschreib einfach, worauf du Lust hast.",
  ],

  // ── Gallery ────────────────────────────────────────────────────────────
  "home.gallery.label": ["Booksellers' picks", "Empfehlungen unserer Buchhändler:innen"],
  "home.edit.title": ["The Shelfwise Edit", "Die Shelfwise-Auswahl"],
  "home.edit.all": ["Explore all books", "Alle Bücher entdecken"],
  "home.edit.pages": ["{pages} pages", "{pages} Seiten"],
  "home.cue.next": [
    "Next: bestsellers, moods and collections",
    "Weiter unten: Bestseller, Stimmungen und Sammlungen",
  ],

  // ── Bestsellers ────────────────────────────────────────────────────────
  "home.best.line1": ["What everyone", "Was gerade alle"],
  "home.best.line2": ["is reading", "lesen"],
  "home.best.note": [
    "Ranked by copies sold in the shop over the last 90 days.",
    "Sortiert nach verkauften Exemplaren im Shop der letzten 90 Tage.",
  ],
  "home.best.all": ["All bestsellers", "Alle Bestseller"],
  "home.index.badge": ["Bestseller", "Bestseller"],
  "home.index.label": ["The bestseller index", "Der Bestseller-Index"],
  "home.index.kicker": ["The bestseller index", "Der Bestseller-Index"],
  "home.trending.rank": ["No. {n}", "Nr. {n}"],

  // ── Feature ────────────────────────────────────────────────────────────
  "home.feature.all": ["The whole list, {count} books", "Die ganze Liste, {count} Bücher"],
  "home.club.kicker": ["The Shelfwise book club", "Der Shelfwise-Buchclub"],
  "home.club.line1": ["Books that", "Bücher, die"],
  "home.club.line2": ["start an", "Debatten"],
  "home.club.line3": ["argument", "auslösen"],
  "home.club.note": [
    "{count} books. Different perspectives. Better conversations.",
    "{count} Bücher. Verschiedene Blickwinkel. Bessere Gespräche.",
  ],
  "home.club.pick": ["Book club pick {n} of {total}", "Buchclub-Auswahl {n} von {total}"],
  "home.club.prev": ["Previous book", "Vorheriges Buch"],
  "home.club.next": ["Next book", "Nächstes Buch"],
  "home.club.goto": ["Book {n}: {title}", "Buch {n}: {title}"],
  "home.club.now": [
    "Book {n} of {total}: {title} by {author}",
    "Buch {n} von {total}: {title} von {author}",
  ],
  "home.club.label": ["The book club's picks", "Die Auswahl des Buchclubs"],

  // ── Moods ──────────────────────────────────────────────────────────────
  "home.mood.line1": ["What are you", "Worauf hast du"],
  "home.mood.line2": ["in the mood for", "gerade Lust"],
  "home.mood.note": [
    "Let your mood decide what comes next.",
    "Lass deine Stimmung entscheiden, was als Nächstes kommt.",
  ],
  "home.mood.kicker": ["Read by mood", "Lesen nach Stimmung"],
  "home.mood.more": ["More in this mood", "Mehr in dieser Stimmung"],
  "home.mood.show": ["Show {title}", "{title} zeigen"],
  "home.mood.pick": ["Choose a mood", "Wähle eine Stimmung"],
  "home.mood.seeAll": ["All {count} books", "Alle {count} Bücher"],
  "mood.think.label": ["Make me think", "Bring mich zum Nachdenken"],
  "mood.think.blurb": ["Literary fiction", "Literarische Romane"],
  "mood.night.label": ["Keep me up at night", "Halt mich wach"],
  "mood.night.blurb": ["Psychological thrillers", "Psychothriller"],
  "mood.heart.label": ["Break my heart", "Brich mir das Herz"],
  "mood.heart.blurb": ["Love stories", "Liebesgeschichten"],
  "mood.elsewhere.label": ["Take me somewhere else", "Nimm mich mit woandershin"],
  "mood.elsewhere.blurb": ["Fantasy", "Fantasy"],
  "mood.challenge.label": ["Challenge what I know", "Stell mein Wissen infrage"],
  "mood.challenge.blurb": ["Science", "Wissenschaft"],
  "mood.past.label": ["Another century", "Ein anderes Jahrhundert"],
  "mood.past.blurb": ["Historical fiction", "Historische Romane"],

  // ── Collections ────────────────────────────────────────────────────────
  "home.collections.line1": ["Shelves with", "Regale mit"],
  "home.collections.line2": ["a point of view", "Haltung"],
  "home.collections.note": [
    "Put together by hand, one theme at a time.",
    "Von Hand zusammengestellt, ein Thema nach dem anderen.",
  ],
  "home.collections.open": ["Open the collection, {count} books", "Zur Sammlung, {count} Bücher"],
  "home.collections.kicker": ["Curated collections", "Kuratierte Sammlungen"],
  "home.collections.explore": [
    "Explore collection · {count} books",
    "Sammlung entdecken · {count} Bücher",
  ],
  "home.collections.label": ["The collections", "Die Sammlungen"],
  "home.collections.prev": ["Previous collection", "Vorherige Sammlung"],
  "home.collections.next": ["Next collection", "Nächste Sammlung"],
  "home.collections.goto": ["Collection {n}: {title}", "Sammlung {n}: {title}"],
  "home.collections.now": [
    "Collection {n} of {total}: {title}",
    "Sammlung {n} von {total}: {title}",
  ],
});
