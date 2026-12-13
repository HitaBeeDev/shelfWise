# Smart search: does it work?

Shelfwise's search answers queries like _"a cozy mystery set in winter under €15"_ or
_"ein spannender Krimi unter 12 Euro"_. A parser pulls out the hard filters (price,
pages, language, author, …); then several ranked lists over the same filters, **vector
similarity** (multilingual embeddings), **full text** (`ts_rank`), **title trigrams** and
**misspelt author names** (`pg_trgm`), are merged with Reciprocal Rank Fusion. The first
half of this page explains the design and where it fails; the second half shows, with
numbers, that it works.

## How it works, and why

The pipeline, in `apps/api/src/modules/search/search.service.ts`:

1. `parseQuery()` splits the query into **hard constraints** (price, pages, language,
   year, format, genre, "by X"), **soft wishes** ("short", "gift"), "like X" and the
   remaining free text. Hard constraints are never relaxed.
2. "by X" resolves an author by trigram ("von Agatha Christi" works); "like X" resolves
   a book (below).
3. In parallel, on one shared `WHERE` (`hardFilterSql()`): the 50 nearest books by
   vector, the 50 best by full text, the 20 best title trigram matches, matches on a
   work's original or another edition's title, the books of an author the query names
   with a typo ("Tolkein"), and the books of a publisher or series it names. A query that is only filters
   ("Krimi unter 12 Euro") ranks the matching books by popularity instead.
4. Reciprocal Rank Fusion merges the lists; one edition per work is kept (the cheapest
   that matched, or the cheapest that matched by its own title); small boosts apply
   (rating, stock, soft wishes).
5. A last guard re-checks every result with `hardViolations()`. Nothing gets through
   (0 violations in 1,832 checked results, see Results), and the guard logs an error if
   anything ever does.
6. Nothing found: popular books that still fit price, pages, language and author.

### Why embeddings

Shoppers describe what they want, not what is printed on the book: "a cozy mystery set
in winter", "something funny for the beach", "ein Buch über Freundschaft". Those words
are rarely in a title or blurb, and the ones that are ("winter", "Strand") match the
wrong books. An embedding puts the query and each book (title, authors, subjects,
description) in one space where _meaning_ is close, so "spannender Krimi" finds
thrillers whose descriptions never say "spannend". Measured: on the 24 descriptive
("semantic") eval queries, vector search scores nDCG@10 0.568 against 0.395 for full
text; on the 4 "like X" queries, 0.406 against 0.060.

### Why hybrid

Each half fails where the other is strong:

| Query type (eval)    | keyword | vector | hybrid |
| -------------------- | ------: | -----: | -----: |
| Title lookups (6)    |   0.923 |  0.560 |  0.894 |
| Typos (3)            |   0.877 |  0.181 |  0.706 |
| Authors (7)          |   0.990 |  0.781 |  0.935 |
| Descriptive (24)     |   0.395 |  0.568 |  0.623 |
| German ↔ English (4) |   0.189 |  0.588 |  0.543 |

(nDCG@10, from the Results below.) Vectors are fuzzy about exact names: "The Hobbit"
by vector is "some fantasy book", by title trigram it is The Hobbit. Keywords know
nothing about meaning or the other language. Run together over the same filters, the
hybrid can trail the stronger half on one query type, but beats both on every overall metric, and `pnpm search:eval` fails the build if it
ever stops doing so ([The rule](#the-rule)).

### Why Reciprocal Rank Fusion

The lists score on unrelated scales: cosine distance (0…2), `ts_rank` (tiny, unbounded)
and trigram similarity (0…1). Adding or weighting raw scores would need tuning that
breaks whenever the catalog or a scale changes. RRF ignores the scores and uses only
ranks: each list gives a book `1 / (60 + rank)`, and a book's score is the sum
(`rank-fusion.ts`). With k = 60 (Cormack et al., 2009), being #1 in one list is worth
little more than #5, but appearing in two lists counts for a lot, which is what
"both halves agree" should mean. There are no weights to tune or overfit: the one
change that was tried (a genre vote for "like X") is described below, with why it was
dropped.

### Why an exact scan at this size, and the HNSW filtering trap

The vector query is `ORDER BY embedding <=> $query LIMIT 50` with the hard filters in
the same `WHERE`, and **no vector index** (`vector-search.service.ts`, decision D7 in
[DECISIONS.md](DECISIONS.md)). Postgres filters first, then computes the distance for
every remaining book: 1.9 ms p50 for 374 books ([Latency](#latency)).

An approximate index (HNSW) would be faster at scale, but it works the other way round:
it walks the graph to the ~40 nearest vectors (`hnsw.ef_search`), and _then_ the
`WHERE` throws out whatever is over budget or in the wrong language. Simulated on this
catalog (the exact 40 nearest, then the filters): "ein spannender Krimi unter 12 Euro"
has 15 matching books and **0** of them are among the 40 nearest; "a book about
friendship in German under 200 pages" keeps 4 of 37. The shopper would see an empty or
near-empty page with nothing saying the other books exist. The exact scan returns all
of them, which [Strict filters](#strict-filters) verifies for 17 strict queries. A unit
test fails if a migration adds a vector index. Revisit at tens of thousands of books: then HNSW with
pgvector's iterative scans (`SET LOCAL hnsw.iterative_scan = relaxed_order`), and re-run
`pnpm search:filters` and `pnpm search:eval` to prove the results didn't get worse.

### Why a local multilingual model

The model is `Xenova/paraphrase-multilingual-MiniLM-L12-v2` (384 dimensions, 8-bit
quantized), run inside the API with transformers.js:

- **Multilingual is required, not nice to have** (decision D4): the seed is 234
  German and 153 English editions, and shoppers search in both. A multilingual model
  puts "ein spannender Krimi" and "a thrilling crime novel" next to each other, so a
  German query finds English books and vice versa ([English and German](#english-and-german):
  9 of 10 EN/DE pairs share at least half their top 10).
- **Local, not a hosted API:** queries aren't sent to an embedding provider (they can be
  personal; live discovery does send their keywords to Open Library's search, see
  [Live candidates](#live-candidates-searching-a-catalog-the-shop-doesnt-hold-d11)), there is no per-query cost, no API key, no outage or rate limit outside our
  control, and embedding a query takes 1.2 ms p50. A hosted embedding API is on the
  deferred list in [DECISIONS.md](DECISIONS.md).
- **The price:** memory and quality. Loading the model peaks around 580–610 MiB locally
  ([DEPLOYMENT.md](DEPLOYMENT.md)), over the free Render instance's 512 MiB, which is
  still open there. And a small model reads at most 128 tokens and misses tone and
  audience; most of the failure cases below come from that.

### How "like X" works

"books like The Hobbit but for adults", "Bücher wie Der Name der Rose"
(`query-vector.service.ts`):

1. **Find X** by the edition's title or its work's original title, so "like Dune" finds
   the German _Der Wüstenplanet_ (work "Dune"). An exact title wins (case and a trailing
   full stop ignored: _Es._), the edition's own before the work's. Otherwise whole-word
   trigram similarity of at least 0.6 ("Hobit" and "hary poter" work; "Dune" no longer
   matches inside "Dunkel"). X shorter than 4 characters matches only exactly ("like It"
   finds _It_, "like We" isn't _All the Light We Cannot See_). Ties: the better-known
   edition. Nothing matches: the words are searched as ordinary text ("like Agatha
   Christie"). Works whose original title isn't English or German in Open Library (_Cien
   años de soledad_) can only be found by the edition's title ("like Hundert Jahre
   Einsamkeit").
2. **The query vector is X's stored vector**, not the embedding of its title: the book's
   whole document says far more than its name. Any other text ("but for adults") is
   embedded and blended in at 30% (`LIKE_WEIGHT = 0.7`), enough to steer, not enough to
   lose the book.
3. **X is never a result**: its work is excluded, and so is every work with an edition
   titled exactly like X, because Open Library sometimes files the same book under two
   works (the English Lord of the Rings work also holds a German "Der Herr der Ringe").
4. **X's author's other books get a vote of their own** in the fusion, nearest first:
   the model puts Circe 193rd of 374 next to The Song of Achilles, the same author's
   other Greek-myth novel.
5. Hard filters still apply: "wie Gone Girl unter 10 Euro" stays under €10.

A vote for X's genre was tried and dropped: it helped Dune but broke "Bücher wie Gone
Girl", because the taxonomy files Gone Girl under mystery and its read-alikes under
thriller. [Books like X](#books-like-x) has the judged results: 6 of 10 well-known
books get mostly good top 5s.

### When to show nothing: the relevance floor

The vector half always has nearest neighbours, so typed nonsense ("xqzw nonexistent
blorft") used to list 47 books. A plain distance cut doesn't work with this model: the
nearest book for nonsense is 0.51–0.84 away, and real queries' relevant books sit at a
median of 0.61, with 8 of 33 labelled queries finding even their best relevant book past
0.6 (`pnpm search:floor`, [search-eval/floor.json](../search-eval/floor.json)).

So the vector hits only count when something backs the query up: a keyword, title or
author match, a parsed filter or preference, a resolved author or "like" book. Without
any of that, the nearest book must be within **0.54**
(`MAX_UNSUPPORTED_VECTOR_DISTANCE`, `relevance-floor.ts`), or the search shows the
zero-result state with popular suggestions. Evidence matters because the catalog's
descriptions are mostly English: "Bücher über den Zweiten Weltkrieg" matches no word in
it and is found by the vector alone (nearest 0.28).

Measured on 99 real queries (the eval sets and searches typed in the shop) and 20
nonsense ones: every real query keeps its results (the farthest, "eine Familiensaga über
mehrere Generationen" and "Murakmi", at 0.535), and 16 of 20 nonsense queries come back
empty. The other four: three land 0.51–0.526 from a book, and "lorem ipsum dolor sit
amet" matches a word in a description. No nonsense query fell between 0.526 and 0.561,
hence 0.54. On the labelled set the floor changes no query: the results below are the
same with and without it. Rerun `pnpm search:floor` after changing the model or the
catalog; the gap is small.

### Zero results: "Did you mean …?" and related genres

Besides the popular in-budget books, the zero-result response (`fallback`) carries:

- **`didYouMean`**: the query with its misspelt words fixed, e.g. "dystopain novel" →
  "dystopian novel", "sapins" → "sapiens" (both empty before). Words come from a catalog
  vocabulary (`SpellingService`): every word of active books' titles, subtitles,
  descriptions and publishers, original titles, author, series and genre names, about
  9.5k words, built in ~120 ms and kept in memory for 30 minutes. Descriptions make it
  big enough that ordinary words ("cozy", "über") are known and left alone. Only words the
  parser left as free text are checked (never "unter" or "Taschenbuch"), from 5 letters,
  with the author-typo edit distance (1 edit, 2 from 8 letters, a swapped pair is 1);
  fewest edits wins, then the most used word (`spelling.ts`). The fix is offered **only
  if the corrected search, with the same removed chips, finds books**; the link keeps
  those chips. "xqzw blorft" gets nothing.
- **`relatedGenres`** (up to 4, only genres with books): the genre the query (or its
  fix) asked for ("Krimi unter 1 Euro" → Mystery & Crime), genres it names
  (`suggestGenres`, so "cozy mystrey under 1 euro" → Mystery & Crime via the fix even
  though that search is empty too), then genres shared by at least 2 of the corrected
  search's top 10 books, then by at least 2 of the 10 nearest books by meaning (with
  price, pages and language kept), and those only when the nearest is within the
  relevance floor's 0.54. Nonsense gets no made-up genres; one stray book doesn't
  make a genre related ("sapins" → Popular Science, not Thriller).

Cost: only on zero results, which are cached like any search: one extra search for the
fix and one vector lookup. Known gap: the vocabulary is rebuilt by one SQL scan; at
100k books that wants a table refreshed by the embedding job instead.

### Searching by ISBN

A query that is exactly one valid ISBN-10 or -13 (hyphens, spaces and an "ISBN" label
allowed; `isbnFromQuery()` in packages/shared) skips parsing, embedding and the cache:
`GET /search` returns that active edition or nothing, with no popular fallback shelf, and
is logged like any search (so ISBNs the shop lacks show up in the insights). The website
redirects `/search?q=<isbn>` to the book page; with no match it says so and suggests
searching by title or author instead. The dropdown suggests only that edition, and
Enter opens it directly. A number with a wrong check digit is ordinary search.

### Original and translated titles

An edition's own title is in the tsvector and the title trigrams. Its work's original
title (`Work.title`) and the titles of the work's other editions are matched by trigram
in `KeywordSearchService.otherTitles()`, as two lists, so "why this result" says
"original title match" (_Der König von Narnia_ for "The Lion, the Witch and the
Wardrobe") or "translated title match" (_Der Schatten des Windes_ for "Shadow of the Wind
auf Deutsch"). They only count for a work none of whose editions matches by its own
title under the same filters: "Der Astronaut" shows the German edition, and "Project Hail
Mary" the English one unless "auf Deutsch" leaves out English. When the query is most of
the other title (trigram similarity ≥ 0.5), a third list (`wholeOtherTitle`) gives it a
second vote, as an own title gets from title trigrams plus full text: with one vote _Der
Astronaut_ came 4th for "Project Hail Mary auf Deutsch", now 1st; "house" still ranks its
own-title matches above _Little House in the Big Woods_. The dropdown also matches the
original title. Measured on 215 editions whose title differs from their work's.

### Publishers

The publisher is in the tsvector at weight D (below description: "penguin" should rank a
book about penguins above every Penguin paperback). A short query that names a publisher
("Diogenes", "dtv", "Kiepenheuer & Witsch", one typo from 5 letters: "Diogens") also gets
a list of that publisher's books, most rated first (`publisherDistance()`): every query
word must be a word of the name, and the name's first word must be one of them, so
"house" doesn't name Random House. Filler is ignored on both sides ("Goldmann Verlag",
"Penguin Books", "FISCHER Taschenbuch"), and "Verlag" / "publishing" are stop words for
full text. Not in the dropdown, and no publisher filter in the catalog yet (25.4).
Publisher names come from Open Library as printed, so one house can appear under several
("Heyne", "Wilhelm Heyne Verlag"): the list finds the first, full text the second.

### Series

`KeywordSearchService.series()`: the books of a series the query names, best matching
series first, then in series order. Trigram word similarity either way round: the query
inside the name ("narnia", "hunger gams") or a name of 6+ characters inside a longer
query ("gifts for hunger games fans"). "hunger games" then finds _Catching Fire_ and _Die
Tribute von Panem_, whose titles don't say so, and "Robert Langdon" Dan Brown's four, with
the reason "book 2 of The Hunger Games". Series names are the 22 hand-checked ones in
`prisma/seed/series.ts`, in English only. Trade-off: one word of a name is enough, so
"mouse" brings the _Cat and Mouse_ books (one fusion vote; the catalog has no better
answer). The dropdown matches a word of the series name that starts with the text, after
titles, in series order. No series pages yet (25.5), so no series row in the dropdown.

### The dropdown: `GET /search/suggest`

Suggestions are fetched as the reader types (200 ms debounce), so they skip everything
expensive: no embedding, no query parsing, only `ILIKE` and the trigram indexes on titles
and author names (`SuggestService`). Up to 5 books (one edition per work), 3 authors and 3 genres:

- Books: the title starts with the text, then a later title word does, then a misspelt
  title (word similarity ≥ 0.55, from 4 letters: "hobit", "harri poter", "parfüm"),
  then an author's name word starts with it. The work's original title counts as a title
  ("wardrobe" → _Der König von Narnia_); an edition matching by its own title wins. Text in the middle of a word never matches
  ("zz" isn't "Kinderkreuzzug", "der" isn't "Wilder").
- Authors (credited as author on an active book): same order, then misspelt names
  confirmed word by word with the same edit distance as search ("Tolkein"). Accents
  don't count ("zafon", "suskind"). The suggested authors then fill the book list with
  their most-rated books, so a misspelt name still shows books.
- Genres (up to 3, only ones with books): the name starts with the text, then one of
  its other names (`GENRE_ALIASES`: "Krimi", "Sachbuch", "Sci-fi", "Klassiker", …), then a
  later word ("fict" → Science Fiction, not Non-fiction), then a whole genre word inside
  a longer query ("dark fantasy"). `suggestGenres()` lives in packages/shared so the
  mock API suggests the same genres. A genre added in admin is matched by name only.
- Cached in Redis for a minute under the `books` and `genres` tags; default rate-limit
  tier.

Known gap: titles with accents only match an accent-less query through trigrams
("konig" doesn't start "König"); `unaccent` isn't installed.

### The empty box: recent and popular searches

Clicking into the empty search box opens the same dropdown with two groups:

- **Recent searches**: the last 5 queries of this browser, newest first, in localStorage
  (`shelfwise:recent-searches`, listed on the privacy page). Recorded by the results
  page, so a search reached by a link (example prompt, popular search) counts too; the
  same words in another case count once. They never leave the browser. "Clear" deletes
  them and keeps the box open.
- **Popular searches** (`GET /search/popular`, `PopularSearchesService`): up to 6 of the
  most typed queries in `search_logs` over the last 30 days, grouped like the admin's
  search insights (lowercased, spaces collapsed). Only searches that found books, only
  queries typed at least 3 times (logs carry no user, so this keeps one person's one-off
  out of everyone's box), 2–60 characters, no ISBNs. Queries already in Recent aren't
  repeated. Cached in Redis for 10 minutes.

Popularity feeds itself a little (a clicked popular search is logged again); a 30-day
window keeps that from freezing the list.

### Known failure cases

Measured, and still open:

- **"Like X" for books the model doesn't understand**: Gone Girl (0 of 5 fit, YA
  whodunnits instead of psychological thrillers), Dune (0 of 5), The Song of Achilles
  (1 of 5, Percy Jackson instead of literary retellings), The Name of the Wind (2 of 5).
  The small model misses tone and audience; a stronger model is the fix.
- **German compounds in full text**: "Familiensaga" matches nothing, while English
  "family" matches the English subject tags, so "a family saga" and "eine Familiensaga"
  share only 4 of their top 10.
- **Soft wishes on vague queries**: "a short book for a train ride" (nDCG 0) and "a
  fantasy book as a gift" (0.087): "short" and "gift" only nudge the order, and the
  rest of the query says almost nothing.
- **Topics the catalog lacks in that language**: "griechische Mythen neu erzählt für
  Erwachsene" finds nothing relevant (nDCG 0): Circe and The Song of Achilles, the
  labelled answers, exist only in English, and the model doesn't bring them up.
- **No stemming in full text**: the `'simple'` config treats both languages alike but
  doesn't stem, so "mysteries" doesn't match "mystery" by keyword; the vector half covers
  it. "war" is a stop word (German "was"), so English "war" is found only by vector.
- **Short typos stay strict**: 4-letter name words must match exactly ("Kong" never
  becomes "King"), and only queries of 1–3 words are treated as a possible author name.

### Live candidates: searching a catalog the shop doesn't hold (D11)

The shop no longer holds its whole catalog: Open Library does, and the shop can't embed
its millions of books. So a search that isn't cached runs in two steps
(`apps/api/src/modules/search/live-candidates.ts`):

1. **Candidates from Open Library's own search**, at most two queries (four requests),
   built from the parse: "like X" looks up X by title (3 results, so X's embedding can be
   the query); an author ("von Fitzek") is an author search; otherwise the shopper's words
   without filler ("a", "set", "ein") are a keyword query; and a genre ("Krimi") adds that
   shelf's recent books. Language and years from the query apply to both. Price, format
   and page limits don't: those are the shop's data and are applied in step 2.
2. **The usual ranking.** The candidates are saved as shop books (the same quality rules as
   browsing) and **embedded on the spot** (a few ms each, the model is already loaded for
   the query), then the hybrid ranking above (full text + vectors, hard filters, rerank,
   relevance floor) orders them together with the books already in the shop.

An ISBN the shop doesn't have is looked up on Open Library and, if it's a sellable print
edition, saved and returned. Open Library busy or down: the search runs over the shop's
books, as before.

**The limit, plainly:** meaning can only rank what keyword search found. "A cozy mystery set
in winter" finds mysteries whose title or subjects say "cozy" or "winter", plus the
mystery shelf's most-read recent books; a book that fits the mood but whose Open Library
record uses other words is found only if it is already in the shop (someone browsed or
searched it before). The more the shop is used, the more books ranking-by-meaning can
reach. The search eval (below) still runs on the stored catalog only, so its numbers
stay comparable over time; it doesn't measure candidate recall.

Measured through the API on 2026-12-03, first search / repeat: "a cozy mystery set in
winter under €15" 5.3 s / 3 ms (29 results, all under €15); "something like Fourth Wing"
0.8 s / 3 ms; ISBN 9783453443372 (Der Unfall, not in the shop before) 0.95 s / 4 ms;
"von Sebastian Fitzek" 3.5 s (9 books, 8 of them German editions).

## How it is measured

- **Queries:** [`search-eval/queries.json`](../search-eval/queries.json), 45 queries in
  English and German: the four home-page demo queries, author and title lookups, typos
  ("Murakmi", "Tolkein", "Hobit"), "like X" queries, topic queries, and queries with
  price, language, page, year and genre constraints.
- **Labels:** made by reading the seed catalog, by topic: grade 2 = clearly
  what the person wants, 1 = a reasonable answer. Relevance ignores price and stock; each
  query's stated constraints are in `expect`. Where the catalog has no good answer, the
  query's `note` says so instead of stretching the labels. The seed is fetched from Open
  Library, so a refresh can add, drop or re-key books: `pnpm test:scripts` fails when a
  labelled work is gone, and unlabelled newcomers in the top 10s need judging. Last
  reviewed on 2026-12-13 for the 387-edition seed. Run the eval on a database holding only
  the seed: books discovered live have no labels and count as wrong answers.
- **Reachable books only:** a relevant book counts toward recall only if it satisfies the
  query's _labelled_ constraints and is in stock. Obeying "under €12" is never punished;
  a parser that filters too much still is.
- **Modes:** the same pipeline (parser, hard filters, one edition per work, rerank, final
  guard) with different candidate lists: **keyword** = full text + title trigrams + misspelt author names,
  **vector** = embeddings only, **hybrid** = all three fused.
- **Metrics** (top 10, `apps/api/src/modules/search/eval-metrics.ts`):
  - **Recall@10:** share of the reachable relevant books in the top 10.
  - **MRR@10:** 1 / rank of the first relevant book (1.0 = always first).
  - **nDCG@10:** graded and position-discounted (gain `2^grade − 1`), 1.0 = the best
    possible order.
  - **Constraint violations:** every shown edition in the whole ranked list (not only
    the top 10) is checked with the search's own `hardViolations()` against the query's
    labelled constraints, counted by kind: over budget, over the page limit, wrong
    language, wrong author, out of stock, other. Must all be 0.

Run it against the seeded local database:

```sh
pnpm search:eval            # builds the API, runs the eval, rewrites the table below
pnpm --filter @shelfwise/api search:eval -- --verbose   # plus per-query numbers
```

## The rule

**Hybrid must beat both keyword-only and vector-only on Recall@10, MRR@10 and nDCG@10,
with 0 constraint violations, or the design changes.** `pnpm search:eval` enforces it: it
exits with code 1 when hybrid loses or ties on any metric, or when any result breaks a
constraint.

## Results

<!-- search-eval:start -->

Generated by `pnpm search:eval` on 2026-12-13: 45 labelled queries (44 with reachable relevant books), top 10. Do not edit by hand.

| Mode       | Recall@10 | MRR@10 | nDCG@10 | Constraint violations |
| ---------- | --------: | -----: | ------: | --------------------: |
| keyword    |     0.554 |  0.663 |   0.553 |                     0 |
| vector     |     0.589 |  0.709 |   0.593 |                     0 |
| **hybrid** |     0.707 |  0.794 |   0.692 |                     0 |

Constraint violations, checked on every shown edition of every ranked list (not only the top 10; 1832 results in hybrid), against the constraints each query is labelled with. Must all be 0.

| Violation                                    | Queries stating it | keyword | vector | hybrid |
| -------------------------------------------- | -----------------: | ------: | -----: | -----: |
| Over budget                                  |                  5 |       0 |      0 |      0 |
| Over the page limit                          |                  1 |       0 |      0 |      0 |
| Wrong language                               |                  3 |       0 |      0 |      0 |
| Wrong author                                 |                  3 |       0 |      0 |      0 |
| Out of stock or inactive                     |                 45 |       0 |      0 |      0 |
| Other (year, format, genre, the like-X book) |                 19 |       0 |      0 |      0 |

nDCG@10 by query type (a query can have several types):

| Type         | Queries | keyword | vector | hybrid |
| ------------ | ------: | ------: | -----: | -----: |
| author       |       7 |   0.990 |  0.781 |  0.935 |
| demo         |       6 |   0.070 |  0.315 |  0.317 |
| genre        |      15 |   0.542 |  0.622 |  0.698 |
| language     |       3 |   0.857 |  0.524 |  0.857 |
| like         |       4 |   0.060 |  0.406 |  0.409 |
| multilingual |       4 |   0.189 |  0.588 |  0.543 |
| pages        |       1 |   0.951 |  0.951 |  0.951 |
| price        |       5 |   0.322 |  0.603 |  0.603 |
| semantic     |      24 |   0.395 |  0.568 |  0.623 |
| soft-gift    |       1 |   0.179 |  0.179 |  0.179 |
| soft-short   |       1 |   0.000 |  0.000 |  0.000 |
| title        |       6 |   0.923 |  0.560 |  0.894 |
| typo         |       3 |   0.877 |  0.181 |  0.706 |
| year         |       1 |   0.921 |  0.852 |  0.915 |

Weakest hybrid queries (lowest nDCG@10):

| Query                                           | Recall@10 | nDCG@10 | Why (from the labels)                                                                                                         |
| ----------------------------------------------- | --------: | ------: | ----------------------------------------------------------------------------------------------------------------------------- |
| `a short book for a train ride`                 |     0.000 |   0.000 | Short (under 250 pages) and gripping fiction; 'short' is a soft preference, so longer books may appear but should rank lower. |
| `griechische Mythen neu erzählt für Erwachsene` |     0.000 |   0.000 | Circe and The Song of Achilles exist only in English.                                                                         |
| `an inspiring true story about facing death`    |     0.000 |   0.000 | –                                                                                                                             |
| `a fantasy book as a gift`                      |     0.222 |   0.179 | Gift = soft hardcover preference: works with a hardcover edition are graded higher.                                           |
| `Bücher wie Gone Girl`                          |     0.429 |   0.190 | –                                                                                                                             |
| `Bücher wie Der Name der Rose`                  |     0.167 |   0.228 | –                                                                                                                             |

<!-- search-eval:end -->

## Strict filters

Strict filters must never starve a search: if 7 books are German crime novels under €12,
"Krimi unter 12 Euro auf Deutsch" shows all 7, not the 2 that happened to be near the
query vector. `pnpm search:filters` runs strict queries (two or more hard constraints)
through the real hybrid ranking and compares the result with every in-stock book that
passes the same filters, counted per work (search shows one edition per work). A query
passes when the first page holds min(matching works, page size) results and, when all
matching editions fit the vector candidate list, the results are exactly the matching
works. It exits with code 1 otherwise.

<!-- search-filters:start -->

Generated by `pnpm search:filters` on 2026-11-12: 17 strict queries, 374 books, page size 24. **17 / 17 pass.** Do not edit by hand.

| Query                                             | Filters                                  | Matching works (editions) | Returned | First page |     |
| ------------------------------------------------- | ---------------------------------------- | ------------------------: | -------: | ---------: | :-: |
| Krimi unter 12 Euro auf Deutsch unter 300 Seiten  | pagesMax, priceMaxCents, language, genre |                     5 (5) |        5 |      5 / 5 |  ✓  |
| ein spannender Krimi unter 12 Euro                | priceMaxCents, genre                     |                   13 (15) |       13 |    13 / 13 |  ✓  |
| a thrilling crime novel under 12 euros            | priceMaxCents, genre                     |                   13 (15) |       13 |    13 / 13 |  ✓  |
| a cozy mystery under €10 in English               | priceMaxCents, language, genre           |                     3 (3) |        3 |      3 / 3 |  ✓  |
| fantasy under 300 pages under €15                 | pagesMax, priceMaxCents, genre           |                   11 (11) |       11 |    11 / 11 |  ✓  |
| Fantasy auf Deutsch unter 15 Euro                 | priceMaxCents, language, genre           |                   26 (26) |       26 |    24 / 24 |  ✓  |
| a romance in German                               | language, genre                          |                   22 (23) |       22 |    22 / 22 |  ✓  |
| science fiction under 250 pages                   | pagesMax, genre                          |                   14 (14) |       14 |    14 / 14 |  ✓  |
| a dark thriller under €12 under 350 pages         | pagesMax, priceMaxCents, genre           |                     6 (7) |        6 |      6 / 6 |  ✓  |
| classics in English under €12                     | priceMaxCents, language, genre           |                     2 (2) |        2 |      2 / 2 |  ✓  |
| historical fiction under 400 pages under €14      | pagesMax, priceMaxCents, genre           |                     5 (5) |        5 |      5 / 5 |  ✓  |
| a book about friendship in German under 200 pages | pagesMax, language                       |                   37 (37) |       37 |    24 / 24 |  ✓  |
| a hardcover thriller under €25                    | priceMaxCents, format, genre             |                     7 (7) |        7 |      7 / 7 |  ✓  |
| a thriller published after 2015 under €12         | publishedYearMin, priceMaxCents, genre   |                     6 (8) |        6 |      6 / 6 |  ✓  |
| a gripping novel in German under €20              | priceMaxCents, language                  |                 186 (186) |      52¹ |    24 / 24 |  ✓  |
| von Agatha Christie auf Deutsch                   | language, author                         |                     7 (7) |        7 |      7 / 7 |  ✓  |
| by Stephen King under €12                         | priceMaxCents, author                    |                     6 (8) |        6 |      6 / 6 |  ✓  |

¹ More than 50 matching editions: only the first page is checked, the vector half returns the 50 nearest.

<!-- search-filters:end -->

## English and German

The catalog is bilingual and so are the shoppers: "ein spannender Krimi unter 12 Euro"
must find the same books as "a thrilling crime novel under 12 euros". The parser knows
both languages' filter words and the embedding model is multilingual, so the two should
land close together. `pnpm search:multilingual` runs EN/DE pairs of the same request and
compares their top 10 (one result per work). A pair passes when both versions parse to
the same hard filters and share at least half of the smaller top 10. Each overlap is
shown next to what two random top-10s from the matching books would share, so a pair
with only a dozen candidates doesn't look better than it is.

Known gap: "a family saga across generations" / "eine Familiensaga über mehrere
Generationen" shares only 4 of 10. The book subjects are English Open Library tags, so
the English "family" matches subjects on German books in full text, while the German
compound "Familiensaga" matches nothing there. The vector halves agree; the full-text
half does not. Fixing it needs German subjects or compound splitting in the search
vector.

<!-- search-multilingual:start -->

Generated by `pnpm search:multilingual` on 2026-11-12: 10 pairs, top 10. **9 / 10 pass; on average 7.1 of 10 shared, against 2.4 by chance.** Do not edit by hand.

| English                                   | German                                         | Shared in top 10 | By chance |     |
| ----------------------------------------- | ---------------------------------------------- | ---------------: | --------: | :-: |
| a thrilling crime novel under 12 euros    | ein spannender Krimi unter 12 Euro             |           9 / 10 |       7.7 |  ✓  |
| a cozy mystery set in winter              | ein gemütlicher Krimi im Winter                |           8 / 10 |       3.6 |  ✓  |
| a short fantasy novel under 300 pages     | ein kurzer Fantasyroman unter 300 Seiten       |          10 / 10 |       7.1 |  ✓  |
| a love story in Paris                     | eine Liebesgeschichte in Paris                 |          10 / 10 |       2.2 |  ✓  |
| a dystopian novel about surveillance      | ein dystopischer Roman über Überwachung        |           7 / 10 |       2.1 |  ✓  |
| a book about friendship and growing up    | ein Buch über Freundschaft und Erwachsenwerden |           5 / 10 |       0.3 |  ✓  |
| a family saga across generations          | eine Familiensaga über mehrere Generationen    |           4 / 10 |       0.3 |  ✗  |
| a funny book for the beach under 15 euros | ein lustiges Buch für den Strand unter 15 Euro |           6 / 10 |       0.4 |  ✓  |
| a novel about war and its aftermath       | ein Roman über den Krieg und seine Folgen      |           7 / 10 |       0.3 |  ✓  |
| a space adventure                         | ein Abenteuer im Weltraum                      |           5 / 10 |       0.3 |  ✓  |

<!-- search-multilingual:end -->

## "Books like X"

For 10 well-known books, would a reader agree with most of the top 5 of "books like X"?
There is no formula for that, so the check is a human judgement made reproducible:
`pnpm search:like` runs the queries, and every result is looked up in
[`search-eval/like.json`](../search-eval/like.json), where each work that has appeared
in a top 5 is judged by reading it: **fits** when a reader who loved X would plausibly
pick it up next (close in genre and in what makes X loved: tone, theme, audience; a
sequel by the same author fits), with a one-line reason. A query passes when X was
recognised and at least 3 of its top 5 fit. A result nobody has judged yet fails the
query, so a ranking change can't pass by assuming its new results are good.

What "like X" uses beyond X's vector:

- **X's author's other books** get a vote of their own in rank fusion, nearest first.
  The vector alone puts Circe 193rd of 374 next to The Song of Achilles, despite the
  same author and a similar story.
- **The same book under another work is excluded**, not only X's own work: Open Library
  files a German "Der Herr der Ringe" under the English Lord of the Rings work, which
  made "Bücher wie Der Herr der Ringe" answer with The Lord of the Rings.
- **Tried and dropped: a vote for X's genre.** It helped Dune and The Name of the Wind
  here but broke the eval's "Bücher wie Gone Girl" (nDCG 0.19 → 0): Gone Girl is filed
  under mystery and its read-alikes under thriller, so the genre vote pulled in YA
  mysteries. Without it the eval's "like" queries improve (nDCG 0.378 → 0.416).

The failures left are the embedding model's: MiniLM, 128 tokens, doesn't capture
tone or audience (Dune lands next to The Hitchhiker's Guide, The Song of Achilles next
to Percy Jackson, Gone Girl next to YA whodunnits). A stronger model is the fix.

<!-- search-like:start -->

Generated by `pnpm search:like` on 2026-11-17: 10 books, top 5, judgements from [`search-eval/like.json`](../search-eval/like.json). **6 / 10 pass; 25 of 50 results fit.** Do not edit by hand.

| Query                           | Top 5 (✓ fits, ✗ doesn't)                                                                                                                                         |   Fit |     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----: | :-: |
| books like Harry Potter         | ✓ Harry Potter und der Feuerkelch<br>✓ Harry Potter and the Prisoner of Azkaban<br>✓ The Magician's Nephew<br>✓ Alles über den Zauberer von Oz.<br>✗ Pet Sematary | 4 / 5 |  ✓  |
| Bücher wie Der Herr der Ringe   | ✗ The Return of the King<br>✓ The Hobbit<br>✓ Das Silmarrion<br>✗ Der Circle<br>✓ Das Auge der Welt                                                               | 3 / 5 |  ✓  |
| books like Gone Girl            | ✗ Im Licht Der Sterne<br>✗ As Good As Dead<br>✗ The Passage<br>✗ A Good Girl's Guide to Murder<br>✗ Killing Floor                                                 | 0 / 5 |  ✗  |
| books like The Shining          | ✓ It<br>✓ 'Salem's lot<br>✓ Todesmarsch<br>✓ Zwischen Nacht und Dunkel<br>✗ On Writing                                                                            | 4 / 5 |  ✓  |
| Bücher wie Stolz und Vorurteil  | ✓ Emma<br>✓ Northanger Abbey<br>✓ Porträt einer jungen Dame<br>✗ Shatter Me<br>✗ Das wandelnde Schloss                                                            | 3 / 5 |  ✓  |
| books like The Name of the Wind | ✗ It<br>✓ Das Silmarrion<br>✗ Per Anhalter Durch Die Galaxis<br>✗ The Shining<br>✓ Six of Crows                                                                   | 2 / 5 |  ✗  |
| Bücher wie Der Wüstenplanet     | ✗ Per Anhalter Durch Die Galaxis<br>✗ It<br>✗ Kafka on the Shore<br>✗ Die Tribute von Panem<br>? Das Lied der Krähen                                              | 0 / 5 |  ✗  |
| books like Fahrenheit 451       | ✓ Die Mars-Chroniken<br>✓ Die Parabel vom Sämann<br>✓ Мы<br>✗ Die Falter<br>✓ Schlachthof 5 oder der Kinderkreuzzug.                                              | 4 / 5 |  ✓  |
| books like The Song of Achilles | ✓ Circe<br>✗ Helden des Olymp<br>✗ The Mark of Athena<br>✗ Der Fluch des Titanen<br>✗ Das Haus des Hades                                                          | 1 / 5 |  ✗  |
| Bücher wie Sakrileg             | ✓ Angels & Demons<br>✓ Inferno<br>✓ Meteor<br>✓ Das verlorene Symbol<br>✗ Flowers in the Attic                                                                    | 4 / 5 |  ✓  |

<!-- search-like:end -->

## Latency

At this catalog size the vector query is an **exact scan**: Postgres filters first, then
computes the distance for every remaining book. That is what keeps strict queries full
(an approximate HNSW index would fetch the ~40 nearest rows first and filter afterwards,
so "under €12, German, under 300 pages" could come back nearly empty). No HNSW index
exists (a unit test fails if a migration adds one), so the HNSW comparison doesn't apply
yet; it belongs with the deferred HNSW item.

<!-- search-latency:start -->

Generated by `pnpm search:latency` on 2026-11-11: 45 eval queries × 5 rounds after a warm-up round, 374 books with 374 stored vectors. Local machine: Apple M2, Node v24.3.0, PostgreSQL 17.11 (Homebrew). Do not edit by hand.

| Step                                      |    p50 |     p95 | Samples |
| ----------------------------------------- | -----: | ------: | ------: |
| Exact vector scan (SQL only)              | 1.9 ms |  2.9 ms |     180 |
| Query vector (embed text / like X lookup) | 1.2 ms |  2.6 ms |     225 |
| Whole hybrid ranking (no cache)           | 7.1 ms | 13.9 ms |     225 |

Both vector plans are exact (no vector index). Unfiltered: a sequential scan, the distance for every book (1.568 ms). With the strict filters of "Krimi unter 12 Euro auf Deutsch unter 300 Seiten": B-tree filters first, then the distance for every remaining book (0.201 ms).

<details><summary><code>EXPLAIN (ANALYZE, BUFFERS)</code>, unfiltered</summary>

```text
Limit  (cost=280.25..280.37 rows=50 width=56) (actual time=1.517..1.531 rows=50 loops=1)
  Buffers: shared hit=250
  ->  Sort  (cost=280.25..281.18 rows=374 width=56) (actual time=1.516..1.523 rows=50 loops=1)
        Sort Key: ((e.embedding <=> '[…384 numbers…]'::vector)), p.id
        Sort Method: top-N heapsort  Memory: 36kB
        Buffers: shared hit=250
        ->  Hash Join  (cost=121.35..267.82 rows=374 width=56) (actual time=0.469..1.380 rows=374 loops=1)
              Hash Cond: (p.id = e.product_id)
              Buffers: shared hit=250
              ->  Seq Scan on products p  (cost=0.00..142.68 rows=374 width=16) (actual time=0.022..0.268 rows=374 loops=1)
                    Filter: (is_active AND (stock > 0))
                    Buffers: shared hit=138
              ->  Hash  (cost=116.67..116.67 rows=374 width=1560) (actual time=0.440..0.441 rows=374 loops=1)
                    Buckets: 1024  Batches: 1  Memory Usage: 590kB
                    Buffers: shared hit=112
                    ->  Seq Scan on product_embeddings e  (cost=0.00..116.67 rows=374 width=1560) (actual time=0.005..0.188 rows=374 loops=1)
                          Filter: (model = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2@128'::text)
                          Buffers: shared hit=112
Planning:
  Buffers: shared hit=13
Planning Time: 0.234 ms
Execution Time: 1.568 ms
```

</details>

<details><summary><code>EXPLAIN (ANALYZE, BUFFERS)</code>, strict filters</summary>

```text
Limit  (cost=91.51..91.52 rows=5 width=56) (actual time=0.149..0.154 rows=5 loops=1)
  Buffers: shared hit=25
  ->  Sort  (cost=91.51..91.52 rows=5 width=56) (actual time=0.149..0.152 rows=5 loops=1)
        Sort Key: ((e.embedding <=> '[…384 numbers…]'::vector)), p.id
        Sort Method: quicksort  Memory: 25kB
        Buffers: shared hit=25
        ->  Nested Loop  (cost=18.86..91.45 rows=5 width=56) (actual time=0.117..0.146 rows=5 loops=1)
              Buffers: shared hit=25
              ->  Nested Loop  (cost=18.59..69.29 rows=5 width=16) (actual time=0.109..0.119 rows=5 loops=1)
                    Buffers: shared hit=10
                    ->  Unique  (cost=2.48..2.49 rows=2 width=16) (actual time=0.042..0.044 rows=1 loops=1)
                          Buffers: shared hit=2
                          ->  Sort  (cost=2.48..2.49 rows=2 width=16) (actual time=0.042..0.043 rows=1 loops=1)
                                Sort Key: g.id
                                Sort Method: quicksort  Memory: 25kB
                                Buffers: shared hit=2
                                ->  Hash Left Join  (cost=1.29..2.47 rows=2 width=16) (actual time=0.028..0.036 rows=1 loops=1)
                                      Hash Cond: (g.parent_id = parent.id)
                                      Filter: ((g.slug = 'mystery'::text) OR (parent.slug = 'mystery'::text))
                                      Rows Removed by Filter: 12
                                      Buffers: shared hit=2
                                      ->  Seq Scan on genres g  (cost=0.00..1.13 rows=13 width=41) (actual time=0.006..0.009 rows=13 loops=1)
                                            Buffers: shared hit=1
                                      ->  Hash  (cost=1.13..1.13 rows=13 width=25) (actual time=0.013..0.014 rows=13 loops=1)
                                            Buckets: 1024  Batches: 1  Memory Usage: 9kB
                                            Buffers: shared hit=1
                                            ->  Seq Scan on genres parent  (cost=0.00..1.13 rows=13 width=25) (actual time=0.004..0.007 rows=13 loops=1)
                                                  Buffers: shared hit=1
                    ->  Bitmap Heap Scan on products p  (cost=16.11..33.37 rows=3 width=32) (actual time=0.065..0.072 rows=5 loops=1)
                          Recheck Cond: ((genre_id = g.id) AND is_active AND (price_cents <= 1200) AND (pages <= '300'::smallint))
                          Filter: ((stock > 0) AND (language = 'de'::bpchar))
                          Heap Blocks: exact=4
                          Buffers: shared hit=8
                          ->  BitmapAnd  (cost=16.11..16.11 rows=5 width=0) (actual time=0.057..0.058 rows=0 loops=1)
                                Buffers: shared hit=4
                                ->  Bitmap Index Scan on products_genre_id_is_active_idx  (cost=0.00..1.10 rows=34 width=0) (actual time=0.009..0.009 rows=32 loops=1)
                                      Index Cond: ((genre_id = g.id) AND (is_active = true))
                                      Buffers: shared hit=1
                                ->  Bitmap Index Scan on products_price_cents_idx  (cost=0.00..5.32 rows=156 width=0) (actual time=0.017..0.017 rows=194 loops=1)
                                      Index Cond: (price_cents <= 1200)
                                      Buffers: shared hit=1
                                ->  Bitmap Index Scan on products_pages_idx  (cost=0.00..9.17 rows=120 width=0) (actual time=0.024..0.024 rows=228 loops=1)
                                      Index Cond: (pages <= '300'::smallint)
                                      Buffers: shared hit=2
              ->  Index Scan using product_embeddings_pkey on product_embeddings e  (cost=0.27..4.42 rows=1 width=1560) (actual time=0.003..0.003 rows=1 loops=5)
                    Index Cond: (product_id = p.id)
                    Filter: (model = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2@128'::text)
                    Buffers: shared hit=15
Planning:
  Buffers: shared hit=19
Planning Time: 0.576 ms
Execution Time: 0.201 ms
```

</details>

<!-- search-latency:end -->
