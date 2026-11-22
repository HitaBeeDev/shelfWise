# Data sources

Where the catalog, covers, descriptions, demo customers and photos come from, the terms
each source sets, and the attribution the shop shows. Terms were checked on
**2026-11-03**; re-check them before a production seed run and update the date.

## Final sources

| Data                                     | Source                                                                   | Stored by us?                                       |
| ---------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------- |
| Books, editions, authors, subjects, ISBN | Open Library (Search API for the seed; monthly dumps for anything large) | Yes, in Postgres                                    |
| Covers                                   | Open Library Covers API, **by cover id only**                            | No: only the cover id; images are fetched on demand |
| Descriptions                             | Open Library work descriptions; gaps written by Shelfwise                | Yes                                                 |
| Prices, stock                            | Made up by the seed (no free source has prices)                          | Yes                                                 |
| Demo customers, addresses, orders        | Faker (`@faker-js/faker`), fixed seed                                    | Yes                                                 |
| Review text                              | Written by hand (Faker produces nonsense sentences)                      | Yes                                                 |
| Awards and nominations                   | Wikidata (CC0), matched on the Open Library work key                     | Yes, on the work                                    |
| Author photos                            | Wikimedia Commons via Wikidata, free licences only, credited             | Link + credit only; image loaded from Commons       |
| Editorial review quotes                  | Entered by staff in the admin; no free source has review text            | Yes, on the edition                                 |
| Lifestyle photos (hero, genre tiles)     | Unsplash and Pexels, downloaded by hand                                  | Yes, as static files, with credits                  |

**Not used: Google Books API.** See [below](#rejected-google-books-api).

## Catalog size

**Target: 300–1,000 editions**, English and German mixed (about 70% / 30%). Enough for
search to be interesting (filters that still return results, near-duplicates to rank,
both languages), small enough for free tiers and for Open Library's API etiquette. At
this size the exact vector scan stays fast ([DECISIONS.md](DECISIONS.md) D7) and the
whole database is a few MB, far under Neon's free storage.

The plan lives in [`scripts/catalog-plan.ts`](../scripts/catalog-plan.ts):

- **20 Open Library subjects**, mapped to the shop's 11 subgenres, two per genre where
  possible so one noisy subject can't empty a genre.
- **Up to 50 results per subject and language** (`language=eng` / `language=ger`):
  40 `search.json` calls in total, about 2,000 candidates. Most are dropped later (no
  ISBN-13, no page count, not an en/de edition, no description), so fetching wide and
  trimming is what lands inside 300–1,000.
- The seed **fails below 300** editions and **trims above 1,000**.
- German supply checked on 2026-11-03: every subject has at least 92 German works on
  Open Library ("dystopias"; most have over 1,000), so the German share isn't limited
  by the source.

## Open Library: catalog data

- **What:** titles, authors, subjects, publishers, page counts, ISBNs, languages,
  publish years, work/edition grouping. No prices; descriptions are patchy.
- **Terms** ([developers/api](https://openlibrary.org/developers/api)):
  - "These APIs are **not** intended to serve as a bulk data backend." Don't bulk-download
    metadata through the APIs, and don't make hundreds of single-book requests: use
    `search.json` for batches. For anything large, use the
    [monthly data dumps](https://openlibrary.org/developers/dumps).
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
  per run (past that, use the dumps). Every response is cached in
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
