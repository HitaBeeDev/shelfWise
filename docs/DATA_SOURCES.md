# Data sources

Where the catalog, covers, descriptions, demo customers and photos come from, the terms
each source sets, and the attribution the shop shows. Terms were checked on
**2026-11-03**; re-check them before a production seed run and update the date.

## Final sources

| Data                                     | Source                                                                                                                                     | Stored by us?                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Books, editions, authors, subjects, ISBN | Open Library, **live** (Search API + batched Books API, as shoppers browse and search; [D11](DECISIONS.md)); the seed's hand-checked books | Only books shoppers saw: identifiers and the edition's facts, in Postgres |
| Covers                                   | Open Library Covers API, **by cover id only**                                                                                              | No: only the cover id; images are fetched on demand                       |
| Descriptions                             | Open Library work descriptions; gaps written by Shelfwise                                                                                  | Yes                                                                       |
| Prices, stock                            | Made up by the seed (no free source has prices)                                                                                            | Yes                                                                       |
| Demo customers, addresses, orders        | Faker (`@faker-js/faker`), fixed seed                                                                                                      | Yes                                                                       |
| Review text                              | Written by hand (Faker produces nonsense sentences)                                                                                        | Yes                                                                       |
| Awards and nominations                   | Wikidata (CC0), matched on the Open Library work key                                                                                       | Yes, on the work                                                          |
| Author photos                            | Wikimedia Commons via Wikidata, free licences only, credited                                                                               | Link + credit only; image loaded from Commons                             |
| Editorial review quotes                  | Entered by staff in the admin; no free source has review text                                                                              | Yes, on the edition                                                       |
| Lifestyle photos (hero, genre tiles)     | Unsplash and Pexels, downloaded by hand                                                                                                    | Yes, as static files, with credits                                        |

**Not used: Google Books API.** See [below](#rejected-google-books-api).

## Live catalog (since 2026-12-03)

The catalog is Open Library's, read live ([DECISIONS.md](DECISIONS.md) D11). There is no
bulk import and no fixed catalog size: a shopper browsing a genre, paging through results
or searching makes the API ask Open Library for **that page** (24 books), and only those
books are saved as shop books. No data dumps are downloaded, no script harvests pages, and
Open Library's full catalog is never stored. Browsing reaches far more than 3,000 books
through ordinary pagination (counts below).

**Requests:** a page nobody has seen costs 2 requests: `search.json` with only the fields
we use, then **one** Books API call (`/api/books?bibkeys=ISBN:…,ISBN:…&jscmd=details`) for
those editions' own records, which hold what the search index doesn't (format, the
edition's page count, its date). A book page opened for the first time adds up to 2 (the
work's description, its other editions). Everything is cached in Redis (search pages 6 h,
ISBN lookups 24 h, editions 24 h, work descriptions 7 days); repeat visits cost nothing.

**Usage rules kept:** all requests are server-side, identified with
`Shelfwise/0.1 (+https://github.com/HitaBeeDev/book-shop; OPEN_LIBRARY_CONTACT_EMAIL)`,
and spaced by one Redis-held budget for the whole deployment: under 3 requests/s when the
email is set, 1/s when not. A 429 pauses every instance (`Retry-After`, else 10 s). A
shopper waits at most 3 s for a request slot; past that the page shows the shop's own
books rather than queueing. Open Library asks for no registration or key: the contact
email is its identification.

**What is shown** (the seed's rules, `packages/shared/src/catalog-rules.ts`, applied to
each result): an edition whose own record states an ISBN-13, an English or German language
(the shelf's, when one is chosen: a work having a German edition doesn't make the edition
returned German), a print format, a page count (16–3,000), a date not before the work's
first publication, a publisher, its **own** cover (never the work's, which may be another
language's artwork) and an author. Rejected: study guides, summaries, vocabulary and
"thesaurus" editions (and the imprints that only print those), exam preparation, workbooks,
reading exercises, abridged and graded editions, box sets, ebooks and audiobooks, manga and
comics, and a second edition of a work already on the page. Missing facts are never filled
in: the edition is skipped. Authors are the edition's own credits (the search index lists
everyone credited on any edition, e.g. a special-edition seller).

**Recent first:** without a year filter, browsing shows works **first published** from
2020 to this year (`first_publish_year`, the work's first edition: a 2025 reprint of an old
novel isn't new). Classics have no floor. Sorted by Open Library reading-log count (the
most-read first), which stays stable from page to page; "Newest" sorts by first
publication. Reading-log counts are Open Library members' reading, never shown as sales.

**Measured 2026-12-03** (one `search.json` page of 24, then one Books API batch):

| Query                                                          | Works found |                       Usable of 24 |        Time |
| -------------------------------------------------------------- | ----------: | ---------------------------------: | ----------: |
| English, first published 2025–26                               |     175,514 |                                 23 |       1.2 s |
| German, first published 2025–26                                |       3,566 |                                 23 |       0.4 s |
| `subject:fiction`, English, 2020–26                            |     247,330 |                                 23 |       1.4 s |
| `subject:fiction`, German, 2020–26 (pages 1 and 2: no overlap) |       1,888 |                            23 / 24 | 0.8 / 0.6 s |
| Fantasy, German, 2020–26                                       |         296 |                                 24 |       0.5 s |
| Books API batch for those 24 German ISBNs                      |             | format stated for 21, pages for 23 |       1.5 s |

"Usable" here is ISBN-13 + the edition's own cover + the right language; the format and
page-count rules then drop a few more, so a live page typically shows 18–23 books. Through
the shop's API: a new German fantasy page took 3.6 s (2 Open Library requests + saving
20 books), the same page again 4 ms.

**Refined 2026-12-03** (D11): queries ask for print editions with a stated format (`format:`
field: 24 of 24 returned editions then state one, English and German alike), "All books"
opens on a six-shelf Discover mix, and counts name their source. Measured: English works
first published since 2020 with such an edition ≈ 47,200; German ≈ 2,460; German new
releases (2025–26) 267. Discover's first page: 20 books from 9 genres, no author twice,
7 requests, 4.9 s cold. An edition's authors are the work's names, narrowed by the
edition's author keys: an edition record credited Ana Huang as "A. H".

**Known gaps:** German coverage is much thinner than English (3,566 vs 175,514 works for
2025–26), German records often lack subjects (those books are shelved under the genre the
shop already keeps their author in, else not shown) and some lack a stated format (not
shown: 12 of Sebastian Fitzek's 24 top results on 2026-12-03). Result counts are Open
Library's matches, an upper bound of what passes the rules. On German new-release pages
(2026-12-03) 9 and 16 of 20 sellable editions had no subjects at all, on the work or the
edition, and no author the shop already shelves: they aren't shown, rather than filed
under a guessed genre ("Der Urknall unserer Sprache" is non-fiction).

### The seed

The seed's 300–1,000 hand-reviewed editions (below) are still loaded by `pnpm db:reset`:
they carry the hand-checked series, awards, review quotes, demo orders and collections.
They are the shop's starting shelf, no longer the whole catalog. The 2026-12-02 plan to
import ~3,000 editions from the monthly dumps is **withdrawn** (D11).

## Open Library: catalog data

- **What:** titles, authors, subjects, publishers, page counts, ISBNs, languages,
  publish years, work/edition grouping. No prices; descriptions are patchy.
- **Terms** ([developers/api](https://openlibrary.org/developers/api)):
  - "These APIs are **not** intended to serve as a bulk data backend." Don't bulk-download
    metadata through the APIs, and don't make hundreds of single-book requests: use
    `search.json` for batches. For anything large, Open Library points to its
    [monthly data dumps](https://openlibrary.org/developers/dumps); Shelfwise doesn't
    use them (D11): it asks only for what a shopper is looking at.
  - Rate limits: 1 request/second unidentified, 3 requests/second when identified.
  - Identify the app with a `User-Agent` header including a contact email.
- **License** ([developers/licensing](https://openlibrary.org/developers/licensing)):
  the Internet Archive "does not assert any new copyright or other proprietary rights"
  over the data, but warns that some contributions may carry existing rights. Book
  metadata (titles, ISBNs, page counts) is factual; descriptions are the part that can
  carry third-party rights, so we keep their origin recorded.
- **How we use it:** `scripts/fetch-sources.ts`, in four cached steps:
  1. `search.json` for each subject × language in `scripts/catalog-plan.ts` (40 calls):
     works, sorted by reading-log count, each with its best-matching edition in that
     language.
  2. The [Books API](https://openlibrary.org/dev/docs/api/books) for those editions'
     ISBNs, **50 per call** (`jscmd=details`), because the search index has no page
     count or physical format. About 40 calls; never one call per book.
  3. Those editions' works, 50 per call through `query.json`, for work descriptions.
  4. Author records, only for authors named in a non-Latin script (村上春樹): their Latin
     spellings, so the shop shows and finds "Haruki Murakami". About 1 call.

  At **most 1 request/second**, with retries on 429/5xx and a hard cap of 120 requests
  per run (past that, it stops: bulk fetching isn't allowed, and Shelfwise doesn't use the
  dumps, D11). Every response is cached in
  `data/raw/openlibrary/` (gitignored): searches per subject, editions one file per
  ISBN (misses included), so reruns make no new calls. It sends:

  ```
  User-Agent: Shelfwise/0.1 (+https://github.com/HitaBeeDev/book-shop; <OPEN_LIBRARY_CONTACT_EMAIL>)
  ```

  ```sh
  pnpm fetch:sources --dry-run                                   # planned requests, no network
  OPEN_LIBRARY_CONTACT_EMAIL=<your email> pnpm fetch:sources  # refuses to run without it
  ```

  The email is only read from the environment; it is never committed.

## Normalizing: raw data → seed books

```sh
pnpm normalize   # no network; reads data/raw/openlibrary/
```

[`scripts/normalize.ts`](../scripts/normalize.ts) maps every cached edition through
`normalizeEdition()` ([`scripts/lib/normalize-edition.ts`](../scripts/lib/normalize-edition.ts))
into the shared `BookSeed` schema and writes, in `data/raw/normalized/` (gitignored):

- `books.json`: the valid books, what `prisma/seed.ts` reads;
- `rejected.json`: every rejected edition with **all** its reasons, not just the first.
- `report.md`: the readable summary of a run: catalog totals by language, format and
  genre; rejections by reason; **what fixing one thing would rescue** (editions rejected
  for that reason only); and the first examples per reason, linked to Open Library.
  Read it after every run: Open Library data is messy, and this is where the next rule
  to fix shows up.

It rejects: no paperback/hardcover format (ebooks, audio, unknown), no page count, not
an English or German edition, no publication year, no publisher, no author, no usable
subjects, no description, spam titles, and anything the `BookSeed` schema refuses. **Genres and tags** (CHECKLIST 8.2, by rules, not by hand):

- **Genre:** [`scripts/lib/genres.ts`](../scripts/lib/genres.ts) holds a lookup table of
  English and German subject patterns for each of the shop's 11 subgenres. Every subject
  of the edition and its work scores a point for each genre it matches; the catalog
  subject that found the book only gets a half-point head start (that alone had filed
  The Martian under thriller). Nonfiction genres sit out when a book's fiction subjects
  outnumber its nonfiction ones (Kafka on the Shore has "Self-actualization (Psychology)"
  among 7 fiction subjects), fiction first published before 1930 leans to classics, and
  shelf-list subjects ("long now manual for civilization") are ignored. We kept the
  shop's 11 subgenres instead of the ~20 the checklist floated: the web app and its mocks
  already use that tree.
- **Tags:** the cleaned subjects (`toTags()`): BISAC subjects split into parts
  ("Fiction, thrillers, suspense" → "thrillers", "suspense"); reading levels, bestseller
  lists, machine tags, library labels and generic words dropped; Spanish and French
  subjects dropped by their accents and a few markers ("romans, nouvelles"). Known gap:
  foreign subjects without accents ("supervivencia", "astronautas") still get through.

**Prices** (`priceFor()`): no free source has prices, so each edition gets one fixed
price from its ISBN: paperback €8–15, hardcover €18–30, always ending in .00 or .99.
The same ISBN always gets the same price, so rerunning the seed never changes a price,
and there is only one price per edition, never a "was" price (Buchpreisbindung,
[DECISIONS.md](DECISIONS.md) D6). Stock (`stockFor()`) is 0–40 the same way, about
1 in 12 out of stock.

Edition rules:

- **Language:** every language the record lists must be English or German (an
  English–German edition takes the first). A record that also lists another language is
  rejected: a translation, a bilingual edition, or a data error (the Estonian
  _Three-Body Problem_ lists "est, eng"). Records with no language use the search index's.
- **Format:** paperback or hardcover by a lookup of Open Library's free-text format,
  English and German names included ("Taschenbuch", "Gebundene Ausgabe", "Turtleback").
  Ebooks, audio and ambiguous values ("paperback; hardcover") are rejected.
- **Pages:** `number_of_pages`, else the largest number in the `pagination` text
  ("xvii, 312 p." → 312).

The
rules it applies (format names, language, pages, year, tags, price, stock) are in
[`scripts/lib/catalog-rules.ts`](../scripts/lib/catalog-rules.ts). It fails below
300 books and trims above 1,000.

**One row per edition, by ISBN-13.** The fetch picks one ISBN per edition and converts
ISBN-10s to ISBN-13 (`pickIsbn13()`, [`scripts/lib/isbn.ts`](../scripts/lib/isbn.ts)).
Before normalizing, `dedupeEditions()` keeps one entry per ISBN-13 **and** per Open
Library edition record (two ISBNs can lead to the same record); extra ones are reported
as duplicates. An edition is also rejected when the record the Books API returned
doesn't carry our ISBN: a record is identified by its own ISBN-13s, and by ISBN-10s only
when it has none (the Estonian _Three-Body Problem_ lists the English edition's ISBN-10
by mistake, and came back for the English ISBN).

**Latin-script author names** (`latinName()`,
[`scripts/lib/author-names.ts`](../scripts/lib/author-names.ts)): a name with no Latin
letters (村上春樹, Александр Солженицын) is replaced by the first clean Latin spelling
from the author record: a bracketed one in the name ("孙武 (Sun Tzu)"), then
`personal_name`, then `alternate_names`. "Last, First" is flipped, ALL CAPS fixed, and
library transliteration marks (Zami͡atin) skipped.

**Works and authors** (`groupCatalog()` in
[`scripts/lib/group.ts`](../scripts/lib/group.ts)): the seed upserts them by Open Library
key, so every book must agree. Open Library has duplicate records, so editions are one
work when they share a work key **or** a title and first author, and one author's
several keys collapse into the most used one (names compared without spacing,
punctuation, case or accents). Each merge is printed. Author credits are cleaned on the
way: placeholders ("n/a", "TBD", a publisher's name) are dropped, and when an edition
credits nobody the work credits, the work's authors win (two Freida McFadden editions
credited B.A. Paris).

**Current run (2026-11-03):** 811 editions → **374 books** (229 German, 145 English;
277 paperback, 97 hardcover; 1 without a cover), 314 works (60 with several editions),
258 authors; merged Stephen King's, Emmi Itäranta's, Suzanne Collins's and Patti
Smith's duplicate keys and a duplicate Pride and Prejudice work. Most rejections are a
missing format (329) or page count (155).

## Open Library Covers API: cover images

- **Terms** ([dev/docs/api/covers](https://openlibrary.org/dev/docs/api/covers)):
  - "Intended for displaying covers on public facing websites and not for bulk
    download. Please, do not crawl our cover API."
  - Requests by identifiers other than cover id and OLID (e.g. ISBN) are rate-limited to
    100 requests per IP every 5 minutes and return **403** when exceeded.
  - "A courtesy link back to Open Library is appreciated."
- **How we use it:** we store only `Product.coverId`. The Next.js image optimizer
  fetches `https://covers.openlibrary.org/b/id/{coverId}-M.jpg` on demand and serves it
  from our own domain (allowed in `apps/web/next.config.ts` for `/b/id/**` only), so
  each cover is requested once per size, not once per visitor, and visitors' IP
  addresses never reach Open Library. **Never request covers by ISBN.** The seed never
  downloads cover images.
- **In code:** the pipeline picks the id with `pickCoverId()` (`scripts/lib/covers.ts`):
  the edition's own first real cover id (Open Library marks deleted covers `-1`), never
  the work's, which is another edition's cover. The shop builds every URL with
  `openLibraryCoverUrl()` / `coverImageUrl()` from `@shelfwise/shared` (a custom admin
  upload wins). `scripts/lib/covers.test.ts` fails if any code requests a cover by ISBN
  or builds the URL anywhere else. On 2026-11-03, 616 of 627 candidate editions had a
  cover id; the other 11 get the fallback. When there is no cover, or Open Library is down,
  `BookCover` draws a fallback cover (see DESIGN.md).
- **Live books** (D11) work the same way: only the edition's own cover id is saved (an
  edition without one isn't shown), and the image comes from the Covers API through the
  same optimizer, lazy-loaded below the first screen.

### Cover review

Open Library's covers are uploaded by its members, and a few are photos of a second-hand copy rather than the publisher's artwork. A cover found to mislead next to the shop's price or edition (a retailer's price sticker, an unrelated promotional label, another edition's or language's artwork, heavy damage, a hand over the book) is listed by cover id in `packages/shared/src/cover-review.ts` with its reason and the date it was checked. Nothing in the artwork is edited. Discovery passes over a listed cover for another of the same edition when Open Library has one (no extra request: the Books API record already lists the edition's covers); otherwise `coverImageUrl` returns no image and the shop's typographic cover (title and author) stands in, with the edition's title, ISBN and format unchanged. There is no automatic image check: covers are flagged when someone sees a problem.

- 2026-12-03: _The Daily Laws_ (Viking hardcover, ISBN 9780593299210): a red "$1.00" sticker; the edition has no other cover, so it shows the typographic cover.

## Descriptions

Smart search embeds the description, so every book needs one. The rule is
`resolveDescription()` in [`scripts/lib/descriptions.ts`](../scripts/lib/descriptions.ts),
first match wins:

1. **The edition's own Open Library description.** Written for that edition, so it is
   in the edition's language: a German paperback gets German text. (Fetched with the
   edition, step 2 of `fetch:sources`.)
2. **The work's Open Library description**, shared by all editions and often English.
   (Fetched in batches of 50 through `query.json`, step 3.)
3. **A Shelfwise description** from [`data/shelfwise-descriptions.json`](../data/shelfwise-descriptions.json),
   only if `"checked": true`.
4. None of these: the book is dropped and logged in the rejected-books report.

Every Open Library text is cleaned first: HTML and markdown removed, credits dropped
("Source: https://…", "(From https://…)", "--Description from www.amazon.com", short
link-only paragraphs, "Contains:" lists), and a second-language copy of the same text cut off
(long entries often repeat themselves in Spanish or German). Under 80 characters
doesn't count ("A novel."). **Spam is rejected:** Open Library is a wiki and some
records are vandalized (betting ads, fake airline "support" phone numbers), so text with
a link, a phone number or betting words is skipped and the next source is tried.
**Wikipedia text is skipped too:** some Open Library entries are copied from Wikipedia,
which is CC BY-SA (credit and share-alike required). A description that mentions
Wikipedia isn't used; the next source is. (2026-11-03: 1 edition and 7 works.)

Many German edition descriptions are publishers' blurbs (they end with "Source:
https://www.dtv.de/…"). `descriptionSource` records `OPEN_LIBRARY` for them, so they can
be found and replaced if that is ever needed.

### Writing the missing ones

```sh
pnpm descriptions:todo   # writes data/raw/descriptions-todo.json and prints counts
```

It lists only editions that could become books (a page count, English or German) with
no usable description, together with their title, authors, language, publisher, year
and subjects. For each one:

- draft 2–4 sentences from **that metadata only** (an LLM is fine for the draft), in the
  edition's language;
- no copied text from publishers, retailers or Google Books, and no plot details the
  metadata doesn't support;
- a person reads it, then adds it under its ISBN-13:

```json
{
  "9780099448822": {
    "description": "A Tokyo student looks back on …",
    "checked": true
  }
}
```

Unchecked drafts (`"checked": false`) are never used.

### Rejected: Google Books API

The original plan was to fill missing descriptions from Google Books. Its terms rule
that out for how we use descriptions:

- [Google APIs Terms](https://developers.google.com/terms) §5(e) (last modified
  2021-11-09): unless the content owner or applicable law permits it, you may not
  "scrape, build databases, or otherwise create permanent copies of such content", or
  "keep cached copies longer than permitted by the cache header". We would store
  descriptions permanently, embed them and cache the raw responses.
- [Google Books branding guidelines](https://developers.google.com/books/branding): a
  "powered by Google" logo next to every result, a prominent link to Google Books for
  every book, and "you must not alter results or content".

Revisit only if that changes, and record the new terms here first.

## Wikimedia Commons: author photos

- **What:** one portrait per author on the author page (CHECKLIST 25.5). Wikidata links
  the person to their Open Library author ID (P648) and to a Commons file (P18); the
  Commons API gives that file's licence, author and a ~400 px thumbnail.
- **Terms:** each Commons file has its own licence. Kept only under CC0, public domain,
  CC BY or CC BY-SA (any version, ported ones too); NC, ND, GFDL-only, fair use and
  unknown are left out, as is CC BY with no named author. The page shows what the licence
  asks for under the photo: "Photo: <author>, <licence, linked>, via Wikimedia Commons
  (linked to the file page)". Only the thumbnail URL and the credit are stored; the image
  is loaded from Commons (through Next's image optimiser) when the page is viewed.
- **How:** `pnpm fetch:author-photos` after `pnpm normalize` (it reads the catalog's
  author keys from `books.json`; cached in `data/raw/wikidata/author-photos.json`,
  `--refresh` to ask again), then `pnpm normalize` again and `db:seed`. 2 SPARQL and ~4
  Commons requests, one a second, a User-Agent naming the script. Only Open Library
  author keys and Commons file names are sent.
- **Cleaning** (`scripts/lib/author-photos.ts`): the credit is Commons' HTML "Artist"
  field as plain text without Wikipedia footnote markers, at most 200 characters;
  thumbnail tracking parameters are dropped; an author with several pictures gets the
  first usable one by file name. The API shows no photo if a stored one stops matching
  `authorPhotoSchema` (e.g. a non-Commons URL).
- **Coverage on 2026-11-22:** 186 of 245 authors have a photo (192 Commons pictures; some
  authors have several), all under a reusable licence.

## Wikidata: awards and nominations

- **What:** for each catalog work, "award received" (P166) and "nominated for" (P1411),
  with the year from the "point in time" qualifier (P585). Matched through Wikidata's
  Open Library work ID (P648), so no title guessing.
- **Terms:** Wikidata's data is [CC0](https://www.wikidata.org/wiki/Wikidata:Licensing):
  stored and shown freely, no attribution required. The book page credits it anyway
  ("From Wikidata" under the awards).
- **How:** `pnpm fetch:awards` after `pnpm fetch:sources` (cached in
  `data/raw/wikidata/awards.json`; `--refresh` to ask again), then `pnpm normalize`. A
  few POST requests to the SPARQL endpoint, one a second, a User-Agent naming the
  script. Only Open Library work keys are sent.
- **Cleaning** (`scripts/lib/awards.ts`): awards with no English or German name are left
  out; a nomination for an award the work then won is left out; a year before the work
  first came out is dropped, keeping the award (Wikidata has _The Road_ winning in 2001).
- **Kept as the source says:** some "awards" are reading lists ("NPR Top 100 Science
  Fiction and Fantasy Books"), and a work's record can carry its earlier short version's
  honours (_Ender's Game_, Hugo nomination for Best Novelette). Coverage on 2026-11-17:
  91 of 314 works, 132 wins and 92 nominations.

## Editorial review quotes

No free source has review text: reviews belong to their publishers, and Open Library
has none. Staff add short quotes the shop may use in the admin book form ("From the
press"), with the source named and a link to the full review where there is one. The
book page shows the section only when there are quotes.

## Faker: demo customers and orders

- [`@faker-js/faker`](https://github.com/faker-js/faker), **MIT** license.
- Customers, addresses and order history for the admin dashboard, with a **fixed seed**
  so every run produces the same data. All generated people are fictional; real-looking
  names are not real customers.
- **Not** for review text: Faker writes nonsense sentences. Reviews are written by hand.

## Unsplash and Pexels: lifestyle photos

- **Terms:**
  - [Unsplash License](https://unsplash.com/license): free for commercial and
    non-commercial use, no permission needed, attribution appreciated. Not allowed:
    selling images without significant modification, or compiling Unsplash images to
    replicate a similar or competing service.
  - [Pexels License](https://www.pexels.com/license/): free to use and modify,
    attribution not required. Not allowed: showing identifiable people in a bad light,
    implying people or brands endorse the shop, redistributing them on stock-photo or
    wallpaper sites, selling unaltered copies, using them as a trademark.
- **How we use them:** a handful of photos downloaded by hand (no API, so no API
  guidelines apply), stored as static files, preferably without identifiable people.
  **We credit every photo anyway**, in the credits table below.

### Photo credits

| File | Photographer | Source page |
| ---- | ------------ | ----------- |

_(add a row for every photo when it is added to the repo)_

## Attribution shown in the shop

- **Footer, every page** (already in `SiteFooter.tsx`): "Book data and covers from
  [Open Library](https://openlibrary.org)."
- **About / credits section:** the Open Library line, plus every photo from the table
  above as "Photo by {photographer} on {Unsplash|Pexels}", linked to the source page.
- **Datenschutz page** (already there): book data and covers come from Open Library;
  covers are fetched by our server, so visitors' IP addresses aren't sent to Open
  Library. Keep it true: never point an `<img>` straight at `covers.openlibrary.org`.
