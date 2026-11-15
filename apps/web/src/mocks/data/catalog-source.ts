/**
 * Hand-curated sample of real books (English + German) for the mock API. Metadata is
 * approximate and descriptions are our own short summaries. ISBNs, prices and stock are
 * generated (see catalog.ts). Real Open Library data replaces this in Phase 8.
 *
 * `editions` lists the formats/languages that exist for the work; each one becomes a
 * product. Works with several editions exercise "Other formats" and search grouping.
 */

export interface SourceEdition {
  format: "PAPERBACK" | "HARDCOVER";
  language: "en" | "de";
  /** Title of this edition when it differs from the work's (translations). */
  title?: string;
  pages: number;
  year: number;
  publisher: string;
  /** Translator credit for translated editions. */
  translator?: string;
  /**
   * Open Library cover id (the real one, from the seeded catalog). A few editions have
   * one, so `pnpm dev:mock` shows real covers like the API does; the rest use the
   * generated fallback cover, the API's "missing cover" case.
   */
  coverId?: number;
}

export interface SourceWork {
  key: string;
  title: string;
  authors: string[];
  genre: string;
  tags: string[];
  firstPublished: number;
  description: string;
  editions: SourceEdition[];
}

export interface SourceGenre {
  slug: string;
  name: string;
  parent: string | null;
}

export const SOURCE_GENRES: SourceGenre[] = [
  { slug: "fiction", name: "Fiction", parent: null },
  { slug: "non-fiction", name: "Non-fiction", parent: null },
  { slug: "mystery", name: "Mystery & Crime", parent: "fiction" },
  { slug: "thriller", name: "Thriller", parent: "fiction" },
  { slug: "fantasy", name: "Fantasy", parent: "fiction" },
  { slug: "science-fiction", name: "Science Fiction", parent: "fiction" },
  { slug: "romance", name: "Romance", parent: "fiction" },
  { slug: "literary", name: "Literary Fiction", parent: "fiction" },
  { slug: "historical", name: "Historical Fiction", parent: "fiction" },
  { slug: "classics", name: "Classics", parent: "fiction" },
  { slug: "history", name: "History", parent: "non-fiction" },
  { slug: "science", name: "Popular Science", parent: "non-fiction" },
  { slug: "biography", name: "Biography & Memoir", parent: "non-fiction" },
];

const pb = (
  language: "en" | "de",
  pages: number,
  year: number,
  publisher: string,
  extra: Partial<SourceEdition> = {},
): SourceEdition => ({ format: "PAPERBACK", language, pages, year, publisher, ...extra });
const hc = (
  language: "en" | "de",
  pages: number,
  year: number,
  publisher: string,
  extra: Partial<SourceEdition> = {},
): SourceEdition => ({ format: "HARDCOVER", language, pages, year, publisher, ...extra });

export const SOURCE_WORKS: SourceWork[] = [
  /* ── Fantasy ── */
  {
    key: "hobbit",
    title: "The Hobbit",
    authors: ["J. R. R. Tolkien"],
    genre: "fantasy",
    tags: ["dragons", "quest", "adventure", "dwarves", "classic fantasy"],
    firstPublished: 1937,
    description:
      "A comfort-loving hobbit is talked into joining thirteen dwarves on a journey to win back their mountain home from a dragon.",
    editions: [
      { ...pb("en", 310, 2012, "HarperCollins"), coverId: 14626130 },
      hc("en", 320, 2013, "HarperCollins"),
      pb("de", 384, 2013, "dtv", {
        title: "Der Hobbit",
        translator: "Wolfgang Krege",
      }),
    ],
  },
  {
    key: "fellowship",
    title: "The Fellowship of the Ring",
    authors: ["J. R. R. Tolkien"],
    genre: "fantasy",
    tags: ["epic fantasy", "quest", "friendship", "good versus evil"],
    firstPublished: 1954,
    description:
      "Frodo inherits a ring of terrible power and sets out with eight companions to keep it from the Dark Lord.",
    editions: [pb("en", 423, 2007, "HarperCollins")],
  },
  {
    key: "earthsea",
    title: "A Wizard of Earthsea",
    authors: ["Ursula K. Le Guin"],
    genre: "fantasy",
    tags: ["magic", "coming of age", "islands", "wizards"],
    firstPublished: 1968,
    description:
      "A gifted, proud boy studies at a school for wizards and releases a shadow he must then hunt across the sea.",
    editions: [{ ...pb("en", 183, 2012, "Penguin"), coverId: 15255407 }],
  },
  {
    key: "name-of-the-wind",
    title: "The Name of the Wind",
    authors: ["Patrick Rothfuss"],
    genre: "fantasy",
    tags: ["magic school", "music", "legend", "adult fantasy"],
    firstPublished: 2007,
    description:
      "An innkeeper with a hidden past tells the true story of how he became the most notorious wizard of his age.",
    editions: [pb("en", 662, 2008, "Gollancz"), hc("en", 662, 2017, "DAW")],
  },
  /* ── Science fiction ── */
  {
    key: "dune",
    title: "Dune",
    authors: ["Frank Herbert"],
    genre: "science-fiction",
    tags: ["desert planet", "politics", "ecology", "space opera"],
    firstPublished: 1965,
    description:
      "On a desert world that holds the most valuable substance in the universe, a young heir is drawn into war and prophecy.",
    editions: [
      { ...pb("en", 617, 2010, "Hodder"), coverId: 6390607 },
      hc("en", 658, 2019, "Ace"),
      pb("de", 800, 2016, "Heyne", {
        title: "Der Wüstenplanet",
        translator: "Jakob Schmidt",
      }),
    ],
  },
  {
    key: "left-hand",
    title: "The Left Hand of Darkness",
    authors: ["Ursula K. Le Guin"],
    genre: "science-fiction",
    tags: ["gender", "winter", "ice", "diplomacy", "anthropology"],
    firstPublished: 1969,
    description:
      "An envoy to an ice-bound planet, whose people have no fixed gender, must cross a glacier with the one person who trusts him.",
    editions: [pb("en", 304, 2018, "Gollancz")],
  },
  {
    key: "hail-mary",
    title: "Project Hail Mary",
    authors: ["Andy Weir"],
    genre: "science-fiction",
    tags: ["space", "science", "first contact", "humour", "survival"],
    firstPublished: 2021,
    description:
      "A schoolteacher wakes up alone on a spaceship with no memory and a few days to save Earth from a dimming sun.",
    editions: [hc("en", 496, 2021, "Ballantine"), pb("en", 496, 2022, "Ballantine")],
  },
  {
    key: "schwarm",
    title: "Der Schwarm",
    authors: ["Frank Schätzing"],
    genre: "thriller",
    tags: ["ocean", "eco-thriller", "science", "catastrophe"],
    firstPublished: 2004,
    description:
      "Whales attack ships and strange worms swarm the seabed: scientists race to understand what the ocean is planning.",
    editions: [pb("de", 1000, 2005, "Fischer"), hc("de", 992, 2004, "Kiepenheuer & Witsch")],
  },
  /* ── Literary ── */
  {
    key: "klara",
    title: "Klara and the Sun",
    authors: ["Kazuo Ishiguro"],
    genre: "literary",
    tags: ["artificial intelligence", "love", "family", "near future"],
    firstPublished: 2021,
    description:
      "An artificial friend watches the world from a shop window and then from the home of the sick girl who chose her.",
    editions: [hc("en", 303, 2021, "Faber & Faber")],
  },
  {
    key: "never-let-me-go",
    title: "Never Let Me Go",
    authors: ["Kazuo Ishiguro"],
    genre: "literary",
    tags: ["boarding school", "friendship", "memory", "dystopia"],
    firstPublished: 2005,
    description:
      "Kathy looks back on her years at an English boarding school and slowly understands what the students were raised for.",
    editions: [pb("en", 288, 2006, "Faber & Faber")],
  },
  {
    key: "remains",
    title: "The Remains of the Day",
    authors: ["Kazuo Ishiguro"],
    genre: "literary",
    tags: ["butler", "duty", "england", "regret", "road trip"],
    firstPublished: 1989,
    description:
      "An English butler takes a rare motoring holiday and reflects on a lifetime of service and a love he never named.",
    editions: [pb("en", 258, 2010, "Faber & Faber")],
  },
  {
    key: "norwegian-wood",
    title: "Norwegian Wood",
    authors: ["Haruki Murakami"],
    genre: "literary",
    tags: ["tokyo", "first love", "grief", "student life"],
    firstPublished: 1987,
    description:
      "A Beatles song takes Toru back to 1960s Tokyo, to two very different young women and the loss that shaped him.",
    editions: [pb("en", 296, 2003, "Vintage", { translator: "Jay Rubin" })],
  },
  {
    key: "kafka-shore",
    title: "Kafka on the Shore",
    authors: ["Haruki Murakami"],
    genre: "literary",
    tags: ["magical realism", "japan", "cats", "runaway"],
    firstPublished: 2002,
    description:
      "A fifteen-year-old runs away from home while an old man who talks to cats is pulled along the same strange road.",
    editions: [pb("en", 505, 2005, "Vintage", { translator: "Philip Gabriel" })],
  },
  {
    key: "parfum",
    title: "Das Parfum",
    authors: ["Patrick Süskind"],
    genre: "literary",
    tags: ["paris", "scent", "obsession", "18th century"],
    firstPublished: 1985,
    description:
      "Ein Junge ohne eigenen Geruch, aber mit der feinsten Nase von Paris, sucht den vollkommenen Duft, um jeden Preis.",
    editions: [{ ...pb("de", 320, 1994, "Diogenes"), coverId: 10668278 }],
  },
  {
    key: "vorleser",
    title: "Der Vorleser",
    authors: ["Bernhard Schlink"],
    genre: "literary",
    tags: ["guilt", "post-war germany", "love", "trial"],
    firstPublished: 1995,
    description:
      "Michael verliebt sich als Fünfzehnjähriger in eine ältere Frau und begegnet ihr Jahre später im Gerichtssaal wieder.",
    editions: [{ ...pb("de", 207, 1997, "Diogenes"), coverId: 10527919 }],
  },
  {
    key: "tschick",
    title: "Tschick",
    authors: ["Wolfgang Herrndorf"],
    genre: "literary",
    tags: ["road trip", "friendship", "summer", "coming of age"],
    firstPublished: 2010,
    description:
      "Zwei Außenseiter klauen in den Sommerferien einen alten Lada und fahren ohne Karte durch Ostdeutschland.",
    editions: [pb("de", 256, 2012, "Rowohlt")],
  },
  {
    key: "altes-land",
    title: "Altes Land",
    authors: ["Dörte Hansen"],
    genre: "literary",
    tags: ["village", "family", "north germany", "refugees"],
    firstPublished: 2015,
    description:
      "In einem alten Bauernhaus an der Elbe leben zwei Frauen, die beide einmal Flüchtlinge waren, nebeneinander her.",
    editions: [pb("de", 288, 2017, "btb")],
  },
  {
    key: "kruso",
    title: "Kruso",
    authors: ["Lutz Seiler"],
    genre: "literary",
    tags: ["hiddensee", "island", "1989", "freedom"],
    firstPublished: 2014,
    description:
      "Im Sommer 1989 spült ein Student auf Hiddensee Geschirr und gerät in den Bann eines charismatischen Abwäschers.",
    editions: [hc("de", 480, 2014, "Suhrkamp")],
  },
  /* ── Mystery & crime ── */
  {
    key: "roger-ackroyd",
    title: "The Murder of Roger Ackroyd",
    authors: ["Agatha Christie"],
    genre: "mystery",
    tags: ["poirot", "village", "classic mystery", "twist"],
    firstPublished: 1926,
    description:
      "A wealthy man is found stabbed in his study, and the retired detective next door agrees to find out why.",
    editions: [pb("en", 288, 2013, "HarperCollins")],
  },
  {
    key: "orient-express",
    title: "Murder on the Orient Express",
    authors: ["Agatha Christie"],
    genre: "mystery",
    tags: ["poirot", "train", "snow", "winter", "locked room", "classic mystery"],
    firstPublished: 1934,
    description:
      "A snowdrift stops the famous train in the night, and by morning one passenger is dead and everyone has an alibi.",
    editions: [
      { ...pb("en", 256, 2017, "HarperCollins"), coverId: 15257421 },
      hc("en", 256, 2017, "HarperCollins"),
      pb("de", 240, 2017, "Atlantik", {
        title: "Mord im Orient-Express",
        translator: "Otto Bayer",
      }),
    ],
  },
  {
    key: "baskervilles",
    title: "The Hound of the Baskervilles",
    authors: ["Arthur Conan Doyle"],
    genre: "mystery",
    tags: ["sherlock holmes", "moor", "gothic", "classic mystery"],
    firstPublished: 1902,
    description:
      "A family legend of a spectral hound brings Holmes and Watson to the fog-bound moors of Devon.",
    editions: [pb("en", 192, 2008, "Penguin")],
  },
  {
    key: "still-life",
    title: "Still Life",
    authors: ["Louise Penny"],
    genre: "mystery",
    tags: ["cozy mystery", "village", "quebec", "autumn", "winter", "gamache"],
    firstPublished: 2005,
    description:
      "In a snug Quebec village, a beloved retired teacher is found dead in the woods, and Inspector Gamache doesn't believe it was an accident.",
    editions: [pb("en", 312, 2008, "Sphere")],
  },
  {
    key: "fatal-grace",
    title: "A Fatal Grace",
    authors: ["Louise Penny"],
    genre: "mystery",
    tags: ["cozy mystery", "winter", "christmas", "snow", "village", "gamache"],
    firstPublished: 2006,
    description:
      "At Christmas in snowbound Three Pines, a woman nobody liked is electrocuted in front of the whole village at the curling match.",
    editions: [pb("en", 352, 2009, "Sphere")],
  },
  {
    key: "thursday-murder-club",
    title: "The Thursday Murder Club",
    authors: ["Richard Osman"],
    genre: "mystery",
    tags: ["cozy mystery", "retirement village", "humour", "friendship"],
    firstPublished: 2020,
    description:
      "Four friends in a retirement village meet weekly to study cold cases, until a real murder lands on their doorstep.",
    editions: [pb("en", 400, 2021, "Penguin"), hc("en", 384, 2020, "Viking")],
  },
  {
    key: "name-der-rose",
    title: "Der Name der Rose",
    authors: ["Umberto Eco"],
    genre: "historical",
    tags: ["monastery", "medieval", "winter", "detective", "library", "krimi"],
    firstPublished: 1980,
    description:
      "Im Winter 1327 untersucht ein Franziskaner in einer Abtei eine Serie rätselhafter Todesfälle rund um eine verbotene Bibliothek.",
    editions: [
      pb("de", 656, 1986, "dtv", { translator: "Burkhart Kroeber" }),
      hc("de", 640, 2012, "Hanser", { translator: "Burkhart Kroeber" }),
    ],
  },
  {
    key: "tannoed",
    title: "Tannöd",
    authors: ["Andrea Maria Schenkel"],
    genre: "mystery",
    tags: ["krimi", "bavaria", "farm", "village", "dark"],
    firstPublished: 2006,
    description:
      "Auf einem abgelegenen Einödhof in Bayern wird eine ganze Familie ermordet. Die Dorfbewohner erzählen, was sie wussten.",
    editions: [pb("de", 128, 2008, "btb")],
  },
  {
    key: "richter-henker",
    title: "Der Richter und sein Henker",
    authors: ["Friedrich Dürrenmatt"],
    genre: "mystery",
    tags: ["krimi", "switzerland", "classic", "school reading"],
    firstPublished: 1950,
    description:
      "Kommissär Bärlach, todkrank, verfolgt einen Mordfall und zugleich eine alte Wette mit seinem lebenslangen Gegenspieler.",
    editions: [pb("de", 144, 1985, "Diogenes")],
  },
  /* ── Thriller ── */
  {
    key: "gone-girl",
    title: "Gone Girl",
    authors: ["Gillian Flynn"],
    genre: "thriller",
    tags: ["marriage", "psychological thriller", "unreliable narrator"],
    firstPublished: 2012,
    description:
      "On their fifth anniversary Amy disappears, and every clue seems to point at her husband.",
    editions: [{ ...pb("en", 432, 2013, "Weidenfeld & Nicolson"), coverId: 15266431 }],
  },
  {
    key: "silent-patient",
    title: "The Silent Patient",
    authors: ["Alex Michaelides"],
    genre: "thriller",
    tags: ["psychological thriller", "therapy", "london", "twist"],
    firstPublished: 2019,
    description:
      "A painter shoots her husband and never speaks again; her therapist is determined to make her talk.",
    editions: [pb("en", 336, 2019, "Orion")],
  },
  /* ── Classics ── */
  {
    key: "pride-prejudice",
    title: "Pride and Prejudice",
    authors: ["Jane Austen"],
    genre: "classics",
    tags: ["regency", "romance", "wit", "family", "england"],
    firstPublished: 1813,
    description:
      "Elizabeth Bennet trades sharp words with the proud Mr Darcy and slowly learns how wrong first impressions can be.",
    editions: [pb("en", 432, 2003, "Penguin"), hc("en", 448, 2019, "Penguin")],
  },
  {
    key: "jane-eyre",
    title: "Jane Eyre",
    authors: ["Charlotte Brontë"],
    genre: "classics",
    tags: ["gothic", "governess", "independence", "romance"],
    firstPublished: 1847,
    description:
      "An orphaned governess finds love at Thornfield Hall, along with a secret locked in its attic.",
    editions: [pb("en", 532, 2006, "Penguin")],
  },
  {
    key: "gatsby",
    title: "The Great Gatsby",
    authors: ["F. Scott Fitzgerald"],
    genre: "classics",
    tags: ["jazz age", "new york", "wealth", "short novel"],
    firstPublished: 1925,
    description:
      "A mysterious millionaire throws dazzling parties on Long Island, all for the woman across the bay.",
    editions: [pb("en", 180, 2004, "Scribner")],
  },
  {
    key: "mice-men",
    title: "Of Mice and Men",
    authors: ["John Steinbeck"],
    genre: "classics",
    tags: ["friendship", "great depression", "short novel", "california"],
    firstPublished: 1937,
    description:
      "Two drifting farmhands share a dream of land of their own, in a short novel that lands like a blow.",
    editions: [pb("en", 107, 2000, "Penguin")],
  },
  {
    key: "old-man-sea",
    title: "The Old Man and the Sea",
    authors: ["Ernest Hemingway"],
    genre: "classics",
    tags: ["fishing", "cuba", "endurance", "short novel"],
    firstPublished: 1952,
    description:
      "An old Cuban fisherman, unlucky for eighty-four days, hooks the biggest fish of his life far out in the Gulf.",
    editions: [pb("en", 127, 1999, "Vintage")],
  },
  {
    key: "verwandlung",
    title: "Die Verwandlung",
    authors: ["Franz Kafka"],
    genre: "classics",
    tags: ["novella", "absurd", "family", "short", "school reading"],
    firstPublished: 1915,
    description:
      "Gregor Samsa erwacht eines Morgens als riesiges Ungeziefer und muss erleben, wie seine Familie darauf reagiert.",
    editions: [pb("de", 96, 2008, "Reclam")],
  },
  {
    key: "process",
    title: "Der Process",
    authors: ["Franz Kafka"],
    genre: "classics",
    tags: ["bureaucracy", "absurd", "guilt", "trial"],
    firstPublished: 1925,
    description:
      "Josef K. wird an seinem dreißigsten Geburtstag verhaftet, ohne je zu erfahren, wessen man ihn beschuldigt.",
    editions: [pb("de", 256, 2006, "Fischer")],
  },
  {
    key: "physiker",
    title: "Die Physiker",
    authors: ["Friedrich Dürrenmatt"],
    genre: "classics",
    tags: ["play", "science", "responsibility", "short", "school reading"],
    firstPublished: 1962,
    description:
      "In einem Sanatorium geben sich drei Physiker als Verrückte aus, und eine Krankenschwester nach der anderen stirbt.",
    editions: [pb("de", 96, 1985, "Diogenes")],
  },
  /* ── Historical ── */
  {
    key: "wolf-hall",
    title: "Wolf Hall",
    authors: ["Hilary Mantel"],
    genre: "historical",
    tags: ["tudor", "henry viii", "politics", "booker prize"],
    firstPublished: 2009,
    description:
      "Thomas Cromwell, a blacksmith's son, rises to become the most powerful man at Henry VIII's dangerous court.",
    editions: [pb("en", 653, 2010, "Fourth Estate"), hc("en", 653, 2009, "Fourth Estate")],
  },
  {
    key: "pillars",
    title: "The Pillars of the Earth",
    authors: ["Ken Follett"],
    genre: "historical",
    tags: ["cathedral", "medieval", "england", "epic"],
    firstPublished: 1989,
    description:
      "A master builder dreams of raising a cathedral in twelfth-century England, through war, famine and ambition.",
    editions: [
      pb("en", 976, 2007, "Pan"),
      pb("de", 1296, 1992, "Bastei Lübbe", {
        title: "Die Säulen der Erde",
        translator: "Gabriele Conrad",
      }),
    ],
  },
  {
    key: "vermessung",
    title: "Die Vermessung der Welt",
    authors: ["Daniel Kehlmann"],
    genre: "historical",
    tags: ["humboldt", "gauss", "science", "humour"],
    firstPublished: 2005,
    description:
      "Alexander von Humboldt reist durch den Dschungel, Carl Friedrich Gauß rechnet zu Hause, und beide vermessen die Welt.",
    editions: [pb("de", 304, 2008, "Rowohlt")],
  },
  /* ── Romance ── */
  {
    key: "beach-read",
    title: "Beach Read",
    authors: ["Emily Henry"],
    genre: "romance",
    tags: ["rom-com", "writers", "summer", "enemies to lovers"],
    firstPublished: 2020,
    description:
      "Two blocked writers with opposite styles swap genres for a summer, and their rivalry gets complicated.",
    editions: [pb("en", 368, 2020, "Penguin")],
  },
  /* ── Non-fiction ── */
  {
    key: "sapiens",
    title: "Sapiens",
    authors: ["Yuval Noah Harari"],
    genre: "history",
    tags: ["human history", "evolution", "big ideas"],
    firstPublished: 2011,
    description:
      "A brisk tour of how one species of ape came to rule the planet, from foraging bands to empires and money.",
    editions: [
      { ...pb("en", 464, 2015, "Vintage"), coverId: 9137127 },
      hc("en", 464, 2014, "Harvill Secker"),
      pb("de", 528, 2015, "Pantheon", {
        title: "Eine kurze Geschichte der Menschheit",
        translator: "Jürgen Neubauer",
      }),
    ],
  },
  {
    key: "short-history",
    title: "A Short History of Nearly Everything",
    authors: ["Bill Bryson"],
    genre: "science",
    tags: ["science", "humour", "universe", "curiosity"],
    firstPublished: 2003,
    description:
      "A curious non-scientist asks how we know what we know, from the Big Bang to the rise of humans.",
    editions: [pb("en", 544, 2004, "Black Swan")],
  },
  {
    key: "educated",
    title: "Educated",
    authors: ["Tara Westover"],
    genre: "biography",
    tags: ["memoir", "education", "family", "idaho"],
    firstPublished: 2018,
    description:
      "Raised without school by survivalist parents in Idaho, a girl teaches herself enough to reach Cambridge.",
    editions: [pb("en", 352, 2018, "Windmill")],
  },
];

/** Short author bios for author pages (most authors have none, like real data). */
export const SOURCE_AUTHOR_BIOS: Record<string, string> = {
  "J. R. R. Tolkien": "English writer and Oxford philologist, creator of Middle-earth.",
  "Ursula K. Le Guin": "American author of science fiction and fantasy, known for Earthsea.",
  "Agatha Christie": "English crime writer, creator of Hercule Poirot and Miss Marple.",
  "Kazuo Ishiguro": "British novelist born in Nagasaki, winner of the 2017 Nobel Prize.",
  "Haruki Murakami": "Japanese novelist known for dreamlike, melancholy fiction.",
  "Louise Penny": "Canadian author of the Chief Inspector Gamache novels.",
  "Franz Kafka":
    "Prager Schriftsteller deutscher Sprache, einer der einflussreichsten Autoren des 20. Jahrhunderts.",
  "Friedrich Dürrenmatt":
    "Schweizer Schriftsteller und Dramatiker, bekannt für Krimis und Komödien.",
};
