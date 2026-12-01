import { area } from "../define";

/** The home page (docs/DESIGN.md "Home page"). */
export const home = area({
  // ── Introduction ───────────────────────────────────────────────────────
  "home.intro.kicker": [
    "Shelfwise — English & German books",
    "Shelfwise — deutsche & englische Bücher",
  ],
  "home.intro.meta": [
    "Fiction and non-fiction, shipped to Germany, Austria and Switzerland",
    "Belletristik und Sachbuch, Versand nach Deutschland, Österreich und in die Schweiz",
  ],
  "home.intro.title": ["Find your next", "Finde deine nächste"],
  "home.intro.titleEmphasis": ["obsession.", "Leidenschaft."],
  "home.intro.lead": [
    "Search by title, author or ISBN, or simply describe the book you're in the mood for.",
    "Such nach Titel, Autor:in oder ISBN – oder beschreib einfach, worauf du Lust hast.",
  ],

  // ── Module A: booksellers' pick ────────────────────────────────────────
  "home.pick.eyebrow": ["Booksellers' pick", "Unsere Empfehlung"],
  "home.pick.choose": ["Our picks", "Unsere Empfehlungen"],
  "home.pick.show": ["Show {title}", "{title} zeigen"],
  "home.pick.cta": ["Discover the book", "Buch entdecken"],

  // ── Module B: new releases ─────────────────────────────────────────────
  "home.releases.title": ["New releases", "Neuerscheinungen"],
  "home.releases.all": ["All new", "Alle neuen"],
  "home.releases.published": ["Published {details}", "Erschienen {details}"],
  "home.releases.choose": ["Recent arrivals", "Neu eingetroffen"],

  // ── Module C: reading by mood ──────────────────────────────────────────
  "home.mood.title": ["Read by mood", "Nach Stimmung lesen"],
  "home.mood.pick": ["Choose a mood", "Wähle eine Stimmung"],
  "home.mood.seeAll": ["All {count} books", "Alle {count} Bücher"],
  "mood.dark.label": ["Dark & mysterious", "Dunkel & geheimnisvoll"],
  "mood.dark.blurb": ["Gothic mysteries", "Düstere Krimis"],
  "mood.escape.label": ["A little escape", "Eine kleine Flucht"],
  "mood.escape.blurb": ["Fantasy worlds", "Fantasywelten"],
  "mood.think.label": ["Make me think", "Zum Nachdenken"],
  "mood.think.blurb": ["Literary fiction", "Literarische Romane"],
  "mood.past.label": ["Another time", "Andere Zeiten"],
  "mood.past.blurb": ["Historical fiction", "Historische Romane"],
  "mood.edge.label": ["Edge of my seat", "Atemlos spannend"],
  "mood.edge.blurb": ["Psychological thrillers", "Psychothriller"],
  "mood.heart.label": ["Something to fall for", "Zum Verlieben"],
  "mood.heart.blurb": ["Love stories", "Liebesgeschichten"],

  // ── Bestsellers ────────────────────────────────────────────────────────
  "home.trending.eyebrow": ["Bestsellers", "Bestseller"],
  "home.trending.title": ["What readers are buying", "Was gerade gekauft wird"],
  "home.trending.description": [
    "Ordered by copies sold in the shop over the last 90 days.",
    "Sortiert nach verkauften Exemplaren im Shop der letzten 90 Tage.",
  ],
  "home.trending.rank": ["No. {n}", "Nr. {n}"],
});
