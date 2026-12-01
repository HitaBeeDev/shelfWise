# Shelfwise — Design direction

Living style guide: run `pnpm dev` and open **`/design`** (dev only).

## Feel: an interactive cultural magazine

Bold, expressive and confident: warm paper and rich black, three loud accents used one at a time, a heavy grotesk against an italic serif, strong colour blocking and asymmetric compositions on a 12-column grid. Books are exhibited one by one, never piled, rotated or overlapped. No gradients, no glass, no pills without a purpose.

## Colour

| Token                          | Light                        | Dark island           | Use                                     |
| ------------------------------ | ---------------------------- | --------------------- | --------------------------------------- |
| `paper` / `surface`            | `#f3f0e7` warm paper / white | `#171714` / `#22221e` | page, bestsellers band                  |
| `surface-sunken`               | `#e8e4d8`                    | `#2c2b26`             | gallery panels at rest, skeletons       |
| `ink` / `ink-muted`            | `#171714` / `#5e5c53`        | `#f3f0e7` / `#a9a699` | text                                    |
| `accent`                       | black (actions)              | acid lime             | buttons, selected states                |
| `vermilion` / `vermilion-deep` | `#dc412c` / `#b8321f`        | lifted                | large type and marks / small text, mood |
| `lime`                         | `#dce780`                    | same                  | sections, tags, the cart badge          |
| `cobalt`                       | `#243fba`                    | lifted                | the feature section, focus ring         |

Contrast (WCAG AA, checked): ink on paper 15.8:1, muted on paper 5.9:1 · ink on lime 13.5:1 · white on cobalt 8.4:1 · white on deep vermilion 6.0:1. Vermilion `#dc412c` is 3.8–4.3:1 with any text colour, so it only carries large type (numerals, the wordmark's square) and graphic marks; small text uses `vermilion-deep`.

`data-theme="dark"` on any element makes it a rich-black island with lime as the accent: the collection poster, the footer, and the controls inside the cobalt feature.

## Type

- **Geist** at black weight, uppercase and tightly tracked: statements, section lines, numerals, the wordmark.
- **Instrument Serif** (one weight, italic): the second voice: italic lines, quotes, the wordmark's "wise". `font-editorial` (Tailwind generated no utility for a token named `font-display`).
- **Fraunces** (serif, soft optical sizes, with italic for emphasis): titles, headings, pull quotes. `font-serif`. Fluid sizes with `clamp()`: `text-display` (hero), `text-headline` (feature titles), `text-title` (section titles), `text-lead`.
- **Geist**: interface and body text: navigation, product data, prices, buttons. `font-sans` (default)
- **IBM Plex Mono**: ISBNs, order numbers, request ids. `font-mono`

All loaded with `next/font` (self-hosted, `latin-ext` for German). Sentence-case labels: no all-caps eyebrows, no wide letter spacing.

## Home page

One 1440px grid (`max-w-shell`, margins 24 / 48 / 64px), shared with the 72px masthead (wordmark: heavy "shelf" + italic "wise" + a vermilion square; a vermilion bar marks the current and hovered nav item; the demo notice sits in the masthead with a lime tag).

The first screen is one composition: from 1024px wide it is `clamp(36rem, 100dvh − 6.375rem, 54rem)` tall (the demo strip is 28px, the header 72px + a 2px rule), so the statement, the gallery heading and the whole gallery fit at once on desktop heights of ~800px and up; shorter screens scroll rather than squeeze.

1. **Statement** (7–8 cols): "READ" in black grotesk over "_differently._" in Instrument Serif italic, at `min(text-display, 13.5dvh)` so short laptop screens keep the gallery; the italic line is pulled up and nudged right for optical alignment. Beside it (4–5 cols): kicker, live stock count, the graphic search (2px black frame, square black button, a hard offset shadow on hover that turns vermilion on focus), example searches as words.
2. **The Shelfwise Edit** (signature): a compact heading on a rule, then six booksellers' picks filling the remaining height. Each panel has its own curated colour environment (`gallery-tones.ts`: midnight, parchment, lavender, jade, clay, olive, rose, steel; soft at rest with ink text, deep when chosen with paper text, all AA; never repeated in a row). Covers are contained, never cropped, on one baseline. Hover opens a panel after 140ms; click, tap and focus at once. The chosen panel widens (450ms), deepens (350ms) and shows cover, title, author, note, price, Add to bag and wishlist in two columns (220ms). Below 1024px: a swipe row, every panel open.
3. **Bestsellers** on white: vermilion rank numerals above large covers; format and rating rise in on hover.
4. **Feature** on cobalt: the book club pick, the collection's own line as headline, an outlined section number behind.
5. **Mood room**: the section takes each mood's colours; covers are wiped in from the side.
6. **Collection spreads**: poster on black, split on lime, index on paper with a vertical title.

Every section shows real catalog data and is left out when there is none. Motion (`HomeMotion`): an opening in CSS from the first paint, then scroll masks (`data-scroll="line" | "clip" | "wipe"`), each once.

## Shape, depth, motion

- Covers keep a 2px radius (`xs`): books are rectangles. Controls use 8–10px (`sm`, `md`), cards and panels 14px (`lg`). Interface shadows stay subtle; depth belongs to the covers.
- `shadow-book`: a tight contact shadow plus a soft lift, used on every cover.
- Motion uses one token scale, never a raw number: `duration-(--motion-press)` 140ms (buttons), `--motion-hover` 200ms (hover, focus), `--motion-menu` 200ms (dropdowns), `--motion-drawer` 300ms (drawers, dialogs), `--motion-results` 360ms (results, filtered lists), `--motion-hero` 600ms (the hero entrance), `--motion-stagger` 70ms between list items. Easing: `ease-page` for movement, `ease-emphasis` for things arriving. Animate `translate`, `scale` and `opacity` only.
- Enter transitions use `starting:` (`@starting-style`), so no `@keyframes` are needed. Under `prefers-reduced-motion` every motion token collapses to ~0 in `globals.css`, so components need no special case; anything that autoplays also checks `usePrefersReducedMotion` and has a pause button.

## Rules

- Every style lives in its component file (CHECKLIST 1.5). Variants are a `const` map resolved with `cn()`.
- Money is formatted only by `PriceTag` / `formatCents` (`12,99 €`, "inkl. 7% MwSt. · zzgl. Versand"). No sale-price styling, ever (Buchpreisbindung).
- Covers are always 2:3. With no cover (or when Open Library is slow or down), `BookCover` draws title + author on a colour picked from the genre.
- Every data view has a skeleton (`Skeleton`/`SkeletonGroup`), an `ErrorState` with "Try again", and every list an `EmptyState`. Major sections are wrapped in `SectionErrorBoundary`.
- Overlays are native `<dialog>` (focus trap, Escape, inert background for free).
