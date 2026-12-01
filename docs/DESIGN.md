# Shelfwise — Design direction

Living style guide: run `pnpm dev` and open **`/design`** (dev only).

## Feel: a curated literary magazine

A sophisticated independent bookshop, art-directed like a cultural magazine: warm paper tones, large editorial serif type, real covers as the colour, and a few deep forest-green sections for atmosphere. Asymmetric compositions on a 12-column grid, no boxes around books, no gradients or glass, nothing generic. Motion is restrained and always has a purpose.

## Colour

Canvas + Ivory + Forest. Warm neutrals carry the interface; **forest green is the one interactive accent** (actions, focus, selection; `discovery` is an alias). Bronze, terracotta and olive are quiet editorial tones for whole sections and tiles, never buttons or text. Green, bronze and red text only ever mean state.

| Token                                | Light                            | Dark (forest night)    | Use                              |
| ------------------------------------ | -------------------------------- | ---------------------- | -------------------------------- |
| `paper`                              | `#f7f5ef` canvas                 | `#0f221c`              | page background                  |
| `surface` / `surface-sunken`         | `#fdfbf7` ivory / `#ece8de`      | `#16302a` / `#1c3a32`  | ivory bands, inputs / wells      |
| `ink` / `ink-muted`                  | `#20231f` / `#61655c`            | `#f1ede3` / `#a7b3aa`  | text                             |
| `line` / `line-strong`               | `#e3e0d7` / `#c9c4b6`            | `#24443a` / `#3a5e52`  | dividers                         |
| `accent` (= `discovery`)             | `#193b32` forest                 | `#d9c29a` bronze light | actions, focus, selection, links |
| `accent-soft`                        | `#e3e9e1` sage wash              | `#233f36`              | selected states, collection tile |
| `apricot` `bronze-soft` `olive-soft` | terracotta, bronze, olive washes | darker washes          | editorial sections and tiles     |
| `bronze` `terracotta` `olive`        | `#b49a70` `#bc7862` `#858e76`    | lifted                 | rules, numerals, decoration only |
| `success` `warning` `danger`         | `#2f6b4f`, `#8a5a12`, `#a8321f`  | lighter tints          | state only: stock, errors        |

Contrast (WCAG AA, checked): ink on canvas 14.6:1, muted on canvas 5.5:1 (on sunken 4.8:1; the brief's `#74776e` was 4.2:1, so it is darkened), forest on canvas 11.2:1, ivory on forest 11.9:1 · dark: muted 7.6:1, bronze-light accent 9.6:1.

Dark mode is forest night, designed rather than inverted. Any element with `data-theme="dark"` flips every token inside it: that is how the booksellers' pick and the footer become forest-green sections in light mode.

## Type

- **Instrument Serif** (one weight, upright and italic): the home page's expressive headings. `font-display`
- **Fraunces** (serif, soft optical sizes, with italic for emphasis): titles, headings, pull quotes. `font-serif`. Fluid sizes with `clamp()`: `text-display` (hero), `text-headline` (feature titles), `text-title` (section titles), `text-lead`.
- **Geist**: interface and body text: navigation, product data, prices, buttons. `font-sans` (default)
- **IBM Plex Mono**: ISBNs, order numbers, request ids. `font-mono`

All loaded with `next/font` (self-hosted, `latin-ext` for German). Sentence-case labels: no all-caps eyebrows, no wide letter spacing.

## Home page

A literary publication with shopping built in, on one 1440px grid (`max-w-shell`, margins 24 / 48 / 64px) shared with the header (72px):

- **Introduction:** a rule with the shop's kicker and facts, then "Find your next _obsession._" in Instrument Serif at `text-display` (52 → 104px), the second line indented to column 5 in forest italic. Each line rises out of its own mask. Below, on the same columns: the lead (cols 1–4) and the editorial search with three real example searches (cols 5–12).
- **Discovery grid**, straight under it: the booksellers' pick (6 cols, the book's genre bookcloth colour, numbered 01–04 instead of arrows; field, cover, title and staff note change together), new releases (3 cols, warm stone, publication details, small covers side by side to switch), reading by mood (3 cols, sage, a sliding indicator, the mood's top book). Modules enter one after another through a clip mask.
- Then bestsellers, the reader's own shelves and the shop's facts on ivory.

Never: overlapping or rotated cover piles, cover carousels with arrows, a 100vh hero, pills without a purpose. Every module shows real catalog data and is left out when there is none.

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
