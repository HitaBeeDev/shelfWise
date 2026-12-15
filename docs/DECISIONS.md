# Shelfwise — Decisions

Short records of decisions that shape the rest of the build. Each one says what was decided and why. Change a decision here first, then in the code.

---

## 0.1 Product decisions

### D1 · Niche: a bookshop for English and German books

- **Decision:** The shop sells new physical books (paperback and hardcover), in English and German.
- **Why:** Books carry rich text (titles, authors, subjects, descriptions), so smart search has real material to work with. Demo queries like "a cozy mystery set in winter under €15" or "something like The Hobbit but for adults" show what hybrid search can do. The name Shelfwise fits.

### D2 · Currency: EUR, stored as integer cents

- **Decision:** One currency, EUR. Every amount is an integer number of cents (`priceCents`, `subtotalCents`, `vatCents`, `totalCents`, …), in the database, the API and the shared Zod schemas. Prices are gross (VAT included).
- **Why:** Floats can't represent cents exactly (`0.1 + 0.2 !== 0.3`), and rounding errors in totals are bugs in money handling. Stripe also works in the smallest currency unit, so cents pass through unchanged.
- **Rules:**
  - The client never sends a price. The server always recomputes totals.
  - Money is formatted in one place only: the `PriceTag` component, using `Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })`.
  - Multi-currency is deferred until real non-EUR users exist.

### D3 · One Next.js app with `(shop)` and `admin` route groups

- **Decision:** Shop and admin live in one Next.js app (`apps/web`), split by route groups. The admin is protected by role (`ADMIN`), enforced on the server.
- **Why:** One deploy, one design system, shared components and API client. A separate admin app is deferred until its bundle or deploy schedule actually needs to differ.
- **Rule:** Admin code is never shipped to shop pages (checked by bundle analysis in Phase 22).

### D4 · Language: English and German shop, English + German search

- **Decision (revised 2026-11-26):** The shop is in **English and German**. English keeps today's URLs (`/books`); German lives under `/de` (`/de/books`), served by the same `[lang]` route (`src/proxy.ts` rewrites English internally). One language drives everything: interface text, example searches and the German- or English-first shelves. The staff-only admin panel stays English. Dictionaries live in `apps/web/src/i18n/messages/`: the home page and site chrome in `en.ts` / `de.ts`, every other part of the shop in `areas/*.ts`, where each key holds its English and German text side by side (a test checks that no key is defined twice and that both languages use the same placeholders). Messages that reach the shop in English (API errors, the shared form validation, smart-search chips and match reasons) stay English at the source, so logs, the admin and cached results read alike, and are translated at display (`i18n/errors.ts`, `i18n/search-text.ts`). Long legal text (Datenschutzerklärung) is written out once per language. Book data (titles, descriptions) and staff-written collection names stay as entered. Search still understands queries in both languages either way.
- **Before:** The UI was English only, with an EN / DE switch for the _book_ language. Revised because a German switch that left the interface English read as broken.
- **Why:** English keeps the portfolio readable for international reviewers. The bilingual catalog fits the German market and shows the multilingual design ("ein spannender Krimi unter 12 Euro").
- **The three things that must agree:**

  | Concern                             | Choice                                                                                                                                                                                                                                                                                             |
  | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Embedding model                     | `Xenova/paraphrase-multilingual-MiniLM-L12-v2` (384 dims, quantized, run locally with transformers.js). **Required**, not optional: both the books and the queries are bilingual                                                                                                                   |
  | Full-text config for the `tsvector` | `'simple'`: no language-specific stemming, so English and German words both match                                                                                                                                                                                                                  |
  | `parseQuery()` keyword lists        | Bilingual: under / unter, by / von, pages / Seiten, in German / auf Deutsch, published after / nach, mystery / Krimi, paperback / Taschenbuch, hardcover / gebunden, gift / Geschenk, cheap / günstig, like / wie, … Price formats: `€15`, `15€`, `15 €`, `15 euros`, `15 Euro`, `€15,00`, `15.00` |

- **Consequence:** `'simple'` gives up stemming ("mysteries" won't match "mystery" in full-text). The vector half of hybrid search covers this, and `pg_trgm` covers typos in titles and author names ("Murakmi"). The search eval (Phase 12.4) includes German queries and checks that German and English versions of the same query return overlapping results.

### D5 · One product = one edition (one ISBN)

- **Decision:** Each `Product` row is one edition with one ISBN-13. Editions of the same book are grouped under a `Work`. Authors are a separate `Author` model with a many-to-many relation to products (with order and role: author, translator, editor). Subjects are stored as tags.
- **Why:** Paperback and hardcover differ in price, stock, page count and ISBN, so they are real separate products. Grouping them under a `Work` lets a book page show "other formats" and lets search show one result per book. This removes the need for a product-variants model.
- **Fields per edition:** `isbn`, `format` (`PAPERBACK | HARDCOVER`), `pages`, `language`, `publishedYear`, `publisher`, plus title, description, price, stock, genre, subjects, cover.

### D6 · German book-market rules

- **Buchpreisbindung (fixed book prices):** new books in Germany have fixed prices by law, so a German bookshop can't freely discount them.
  - **Decision:** No discounts on new books anywhere. There is no sale-price field (`compareAtCents`), no strike-through price, and nothing in checkout can lower a book's price. Enforced in the API, not only the UI. The README explains it.
  - **Why:** It's the law for the market the shop targets, and it shows domain understanding, not just code.
  - **No "discounted books" section either** (2026-11-20). The law allows lower prices only for Mängelexemplare (marked damaged copies), used copies and titles whose binding the publisher lifted; the shop sells none of those (D1). The homepage has an "Under €10" shelf instead: books whose fixed price is low, never worded as a sale.
- **7% VAT on books** (not the standard 19%):
  - **Decision:** Prices are gross and shown as **"inkl. 7% MwSt."**, with **"zzgl. Versand"** (plus shipping) linking to shipping info. Orders store the VAT amount and each line's VAT rate as a snapshot.
- **Legal pages and demo notice:**
  - **Revised 2026-12-14:** the Impressum and Datenschutz pages are removed, and so are registration, Google sign-in, email verification and password reset. Only the published demo account can sign in, and the footer says why.
  - A **demo-shop banner on every page**: "Demo shop. Payments are Stripe test mode, no real orders are shipped, use card 4242 4242 4242 4242". It can't be dismissed on checkout, and checkout repeats it above the payment step.

---

## 7 Data model decisions

### D7 · No vector index by default

- **Decision:** `product_embeddings.embedding` has no HNSW or IVFFlat index. Semantic search is an exact scan: `ORDER BY embedding <=> $query LIMIT k`, with the hard filters (price, language, pages, format, genre) in the same query's `WHERE`.
- **Why:** At 300–1,000 books, an exact scan over 384-dimension vectors takes a few milliseconds. It is always correct: every row that passes the filters is ranked, so "under €15, in German, under 200 pages" returns every match. An approximate index first finds a fixed number of nearest candidates (~40 by default) and filters after, so strict filters can leave 3 results or none.
- **Re-measured for 3,000 books (2026-12-02):** a copy of the local database padded to 1,112 / 2,282 / 3,062 editions (real 384-dimension vectors, local Postgres 17 on an Apple-silicon laptop). The vector query's execution time, p50 of 10 runs after a warm-up: **2.2 / 4.0 / 4.6 ms** unfiltered, **2.0 / 3.7 / 5.1 ms** with a language + price filter. The whole database at 3,062 editions: **35 MB** (products 16 MB with their indexes, embeddings 6.3 MB). The decision holds at 3,000: no index.
- **With the live catalog (D11, 2026-12-03):** the database no longer holds a fixed catalog. It grows by the books shoppers actually open, browse or search for, a page at a time. The exact scan stays right while that is thousands of rows; the measurements above are the yardstick.
- **Revisit when:** the catalog reaches tens of thousands of books, or measured search latency says so. Then add HNSW (`vector_cosine_ops`, raw SQL) with pgvector's iterative index scans (`SET LOCAL hnsw.iterative_scan = relaxed_order` inside a transaction), and re-run the search eval to confirm the results didn't get worse.

---

### D8 · Authorise at checkout, capture after the stock is reserved

- **Decision:** Checkout creates a Stripe PaymentIntent with `capture_method: manual`. The payment webhook reserves the stock (conditional update, all or nothing) and only then captures. If a book sold out in between, the authorisation is cancelled.
- **Why:** The customer who loses the race for the last copy is never charged and refunded, and the shop never loses a processing fee on a refund. Reserving stock earlier (cart or payment page) would let abandoned checkouts hold books hostage.
- **Consequence:** Capture is a second step that can fail: it runs as a retried job, and orders still uncaptured near the ~7-day authorisation limit are flagged. Payment methods without manual capture aren't offered. Details: [PAYMENTS.md](PAYMENTS.md).

---

### D9 · Website and API under one parent domain

- **Decision (2026-11-15):** production serves the website and the API on subdomains of one domain we own (e.g. `shop.example` on Vercel, `api.example` on Render). The refresh token is an httpOnly, Secure, `SameSite=Lax`, host-only cookie on the API's domain, path `/api/v1/auth`.
- **Why:** on `*.vercel.app` and `*.onrender.com` the two are different sites, so the API's cookie would be third-party, which Safari and Chrome block: nobody would stay signed in. Same site, the browser sends the Lax cookie with the website's credentialed requests to the API. The alternative, proxying the API through Next.js rewrites, costs an extra hop on every call, hides client IPs from the API's rate limits, and can't carry WebSockets.
- **Consequence:** a domain (~€10/year) with DNS on Vercel and Render; `WEB_ORIGIN` and `NEXT_PUBLIC_API_URL` use the custom hostnames. Setup: [DEPLOYMENT.md](DEPLOYMENT.md#domains-and-the-auth-cookie).

---

### D10 · Personal shelves: hand-checked series, measured similarity, opt-in history

- **Decision (2026-11-19):** the homepage's personal shelves (next in a series you own, more by authors you bought, like what you looked at, picked for you) are computed on request from purchases, ratings, chosen genres and the browser's recently viewed list. Nothing is stored as a profile.
- **Series are hand-checked** (`apps/api/prisma/seed/series.ts`, 22 series), numbered in publication order. Open Library's `series:` tags were tried first and dropped: most series books have none, Twilight is tagged with a Portuguese series name, and some work years are wrong (The Blood of Olympus says 2001), so they can't give the order either.
- **Series pages (2026-11-22, CHECKLIST 25.5)** build on the same hand-checked data. A work in a series is a volume (a number), a box set (the numbers it holds) or a companion book (neither); reading order is a second number, set only where the story's order differs (Narnia, the Hunger Games prequels). Missing numbers are shown only up to the highest volume the shop carries: how many volumes a series has isn't recorded, so the page never claims "3 of 7". Upcoming volumes wait for release dates (25.11 Preorders).
- **"Like it" means cosine similarity ≥ 0.45**, measured on the seeded catalog: a book's real neighbours score 0.45–0.75, and around 0.40 the list turns random. Re-measure if the embedding model changes.
- **Personalised suggestions need consent** (2026-11-19, `users.personalized_at`, off by default): a signed-in reader's purchases, ratings, interests, views and "Not interested" feed the recommendation shelves only after they switch it on (GDPR Art. 6 (1) (a)); off withdraws at once and shows the generic homepage. Legitimate interest was considered and dropped: building suggestions from someone's reading is profiling a reader may not expect, and consent is the cleaner basis for a shop that wants to be trusted. The timestamp is the record of consent. Guests aren't asked: their only signals are browser lists they opted into themselves. The demo reader is seeded with consent so the public demo shows the feature.
- **Recently viewed is opt-in** ("Remember books I look at", off by default, this browser only). Storing it by default would be personalisation without consent; as a switch the visitor turns on, it stays "a setting you chose" (§ 25 (2) TDDDG) and the shop needs no consent banner. Turning it off deletes the list. The API never stores it.

---

### D11 · Live book discovery from Open Library, no bulk catalog

- **Decision (2026-12-03):** Open Library is the shop's only external book source, and the shop reads it **live**: catalog pages, search and book pages ask Open Library's Search API (and, for one page of results, one batched Books API call) when a shopper asks for them, 24 books at a time. Nothing is downloaded in bulk: no monthly data dumps, no harvesting script, no pre-imported catalog. The full Open Library catalog is never stored.
- **Replaces:** the 300–1,000-edition seed as the whole catalog, and the plan (2026-12-02) to import ~3,000 editions from the monthly dumps. The seed's hand-checked books stay: they carry the series, awards, reviews and collections.
- **Why:** the shop should feel like an online bookshop with thousands of current books in English and German, without a multi-gigabyte dataset on a laptop or in the database. Open Library allows low-volume, human-driven use of its API; it does not allow using it as a bulk data backend, so every request is made because a shopper asked for something, and answers are cached.
- **How:**
  - **Discovery** (`apps/api/src/modules/open-library/`): a `BookProvider` (search by genre, language, first-publication years, title, author, ISBN or words; a book by ISBN; a work's description; a work's editions) implemented by `OpenLibraryProvider`. Browsing shows works **first published from 2020 on** unless the shopper picks years (classics have no floor); "relevance" is "most read by Open Library members", which is stable from page to page. Manga and comics are left out.
  - **Quality** (`packages/shared/src/catalog-rules.ts`, the seed's rules): an edition is shown only if its own record states an ISBN-13, its language (English or German, matching the shelf), a print format, a page count, its date, its publisher and its own cover. Study guides, summaries, vocabulary/"thesaurus" editions, exam prep, abridged editions and box sets are rejected. Missing facts are never filled in: such an edition is skipped, not guessed.
  - **Saved as shop books** (`LiveCatalogService`): a book a shopper sees becomes a `Product` row, so carts, wishlists, orders and reviews reference it like any other. The row holds the Open Library work key and ISBN, the edition's facts as Open Library states them, the cover **id** (the image is loaded from covers.openlibrary.org, never stored), and the shop's own **demo** price and stock (`priceFor` / `stockFor`, the seed's rules: stable per ISBN). Saved rows are never overwritten from Open Library.
  - **Shop-only filters stay on Postgres** (`products/live-list.ts`): price, page count, the shop's ratings, awards, reading age, signed editions, tags, an explicit stock filter, and the bestselling, price, rating, recently-added and author sorts are answered from the books the shop has. Open Library has no such data, and nothing is approximated. The page says so: `BookListResponse.catalog` names the source, the count reads "N books in the Shelfwise demo shop" and a line explains why. The sort menu groups its options under "Open Library" and "Shelfwise demo shop".
  - **Print editions only, by query** (2026-12-03): every search carries `format:(paperback OR hardcover OR …)` in English and German spellings, so the edition Open Library returns for a work is one whose format is stated (without it, 11 of 24 results on the default page had none). The format filter is live.
  - **Discover and shelves** (2026-12-03): "All books" opens on Discover, a mix of six shelves (modern fiction, crime, fantasy and science fiction, romance, lives, ideas: history, science, psychology, philosophy), six candidates each, dealt round-robin with one book per author per page: 7 requests for a new page (6 searches at once, one Books API batch). Open Library's most-read recent books are mostly romance and romantasy, which made the plain list one genre. Tabs above the results pick a real query instead: New releases (first published last year or this year), Most read (since 2020), Modern fiction, Non-fiction, Classics. **Refined (2026-12-03):** the shelves are dealt literary and historical fiction, crime, lives, fantasy and science fiction, ideas (history, popular science, psychology, philosophy), then romance, so the first row of five is five kinds of book and romance opens the second. Each shelf leaves out works another shelf owns (romance everywhere but its own shelf, fiction from ideas, children's books and verse from all), filtered on the results' subjects rather than in the query: as `-subject:` clauses every search took 4–9 s and Discover timed out. Only crime asks Open Library for `-subject:"romance"`, since its most-read "thrillers" are 7 in 8 dark romance. Self-publishing platforms (Independently Published, Notion Press, CreateSpace…) are skipped on Discover by the edition's publisher (as a query clause it took over 10 s). 8 candidates per shelf; still 7 requests a page. Discover's default order is labelled "Our selection", since it is a mix and not one most-read list; on a shelf or genre the same default is "Most read".
  - **Long browsing** (2026-12-03): on desktop the catalog's sidebar is sticky under the header and scrolls on its own, and the header stays on screen in the catalog; once the masthead's search has scrolled away the header's search box comes in (one box in sight at a time, sharing what's typed), the same pattern as the home page's hero. Phones keep the header that tucks away on scroll. The filters are split into the ones Open Library answers (format, language, year, author, publisher) and the demo shop's (delivery, awards, price, length, rating, age, edition), each half saying which books it searches.
  - **Counts** say what they count: "About 47,233 matching works on Open Library" (formatted per language; approximate, Open Library's totals vary between requests), never as stock. The sidebar's per-genre counts are gone: they were the shop's saved books. Pages stop at 125 (3,000 works per listing; Open Library takes ~1 s for page 125 but ~6 s for page 400).
  - **Sorts:** Most read (reading-log count, labelled as reading, never sales), Newest (first publication), Title. Open Library's `sort=old` isn't offered: its oldest records are dated 0 and 1000. Ratings stay the shop's own reviews; Open Library's ratings aren't mixed in.
  - **Search** works on candidates (docs/SEARCH.md "Live candidates"): Open Library's keyword search finds up to two pages of candidates for what the shopper asked, they are saved and embedded on the spot, and the existing hybrid ranking orders them with the shop's books. An ISBN the shop doesn't have is looked up live.
  - **Limits** (`rate-limit.ts`): one request budget for the whole deployment, booked in Redis, under 3 requests/s identified (`OPEN_LIBRARY_CONTACT_EMAIL`) or 1/s otherwise; a 429 cools every instance down; a shopper waits at most 3 s for a slot, then sees the shop's own books instead. In-flight deduplication, timeouts, retries with backoff, and Redis caching (search pages 6 h, editions 24 h, works 7 days).
- **Consequences:**
  - Result counts on live pages are Open Library's (`numFound`): an upper bound, since a page shows the editions that pass the rules (typically 18–23 of 24; German pages fewer, see DATA_SOURCES.md).
  - Open Library busy or down: the shop's own books answer at once, labelled, and that page is cached 15 s instead of 5 min.
  - **Shelving books Open Library says nothing about** (2026-12-03, `open-library/shelve.ts`): many German records have no subjects on the edition or the work (9 and 16 of 20 on two German new-release pages). After the author rule, such a book goes on the shop's Fiction or Non-fiction shelf by similarity to the shop's own books in each (the search model, local), only with a clear lead (cosine margin 0.05; measured on the shop's books: 96.9% right at 0.04). Never a specific genre. German new releases went from 13 and 6 books per page to 18 and 13. The rejected alternative, asking Open Library only for works with subjects, left 53 German new releases instead of 271.
  - **Waiting for Open Library** (2026-12-03): its searches take 1–6 s on its side. The provider cache is stale-while-revalidate: fresh for 6 h, then still answered at once while one background refresh (one per key across instances, a Redis lock) replaces it, for up to 7 days. A page waits for Open Library only if nobody opened it in a week.
  - **Homepage** (2026-12-03): the collections list contemporary books (2020–26, English and German), resolved on Open Library and saved through the same rules by `pnpm collections:sync` (also after `pnpm db:reset`, since the seed can only link books it has). The masthead line counts what there is to discover, "Over N recent books, live from Open Library" (the Most-read shelf's count, rounded down), instead of the shop's stock. Bestsellers stay the shop's own sales and say so.
  - A book that's new to the shop costs ~1–4 s the first time anyone opens its page of results; after that it is served from cache in milliseconds.
  - German coverage is thinner than English, and some German editions lack a stated format on Open Library: those are skipped.
  - "Bestsellers" remain the shop's own sales. Open Library reading-log counts are never shown as sales.
  - `OPEN_LIBRARY_LIVE=false` turns discovery off (the shop serves the books it has); tests run with it off.

---

## Scope: v1 and v2

### v1 (Gates 1–3)

- Catalog: genres, filters (price, format, language, pages, year, author), sorting, pagination, book pages with "other formats", author pages, reviews
- ★ Smart search: hybrid pgvector + full-text + hard filters, bilingual query parsing, "books like X", interpreted chips, measured with an eval set
- Cart: guest + signed-in, merged on login
- ★ Checkout with Stripe test mode: authorise → reserve stock → capture, idempotent webhooks, no overselling, 7% VAT
- Order history and status timeline
- Auth: one published demo account (JWT with rotating refresh); no registration
- Background jobs: emails, low-stock alerts, embedding generation, capture, order expiry
- Admin panel: dashboard, orders, books, authors, inventory, customers, search insights
- ★ Live order feed over WebSockets
- Demo banner, Buchpreisbindung note
- Tests, CI/CD, deployment, monitoring, docs

### v2 (only after the Phase 12 eval numbers are good)

- Grounded shopping assistant: a chat that only calls the shop's own API (search, similar books, book detail, own order status, add to cart with confirmation), never chats freely

### D12 · One Vercel project: the API runs inside the website

- **Decision (2026-12-15):** production is one Vercel project. The website's route `apps/web/src/app/api/v1/[...path]/route.ts` starts the unchanged Nest app once per function instance (`apps/api/src/serverless.ts`) and forwards every `/api/v1` request to it. Neon and Upstash come from the Vercel Marketplace. Supersedes D9's two domains and the Render blueprint.
- **Why:** a free deployment a visitor can use: one origin makes the sign-in cookie first-party on `*.vercel.app` without buying a domain, and there is no second host to keep awake.
- **Consequence:** no long-running process. Queued jobs run in the function right after the response (`JOBS_INLINE`, `src/queues/inline-queue.ts`, a few quick retries instead of BullMQ's hours), sweeps run when due as requests arrive plus once a day from Vercel Cron, email is off without a Resend key (`EMAIL_OFF`), and the admin feed polls every 15 s instead of Socket.IO. The function carries the search model and ONNX Runtime's Linux build: ~237 MB of Vercel's 250 MB limit, so a bigger model needs its own function. Locally nothing changes: API on :4000 with its worker.

---

### Deferred (adopt only when a real need appears)

- Mängelexemplare / price-binding-lifted titles at a lower price: a condition field, own stock and ISBN handling, and the "Mängelexemplar" stamp shown on the book page
- Multi-currency / more languages
- A dedicated search engine (Elasticsearch)
- A hosted embedding API
- A separate admin app
- Ebooks / audiobooks
- Used books and remainders (Mängelexemplare): the only books that may be discounted
- Discount codes (only on non-book items or shipping), wishlist, series ordering, back-in-stock notifications
- Stripe Tax / real shipping rates

### Not doing

Microservices, GraphQL alongside REST, Kubernetes, a free-chatting chatbot, a custom payment flow outside Stripe, marketplace/multi-vendor, native mobile apps, a recommendation model trained from scratch, real-money mode, bulk-scraping Open Library through its API, downloading or importing Open Library's data dumps (D11).
