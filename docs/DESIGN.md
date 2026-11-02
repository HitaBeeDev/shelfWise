# Shelfwise — Design direction

Living style guide: run `pnpm dev` and open **`/design`** (dev only).

## Feel: an independent bookshop's reading room

Warm uncoated paper, ink, bookcloth colours. Calm and text-first: the books (covers, titles) supply the colour, the interface stays quiet around them. No gradients, no glass, no pill buttons.

## Colour

Semantic tokens only (`bg-paper`, `text-ink`, `bg-accent`, …). The default Tailwind palette is switched off in `@theme`, so off-palette colours can't creep in.

| Token                        | Light                  | Dark                  | Use                                |
| ---------------------------- | ---------------------- | --------------------- | ---------------------------------- |
| `paper`                      | `#f6f1e7` warm paper   | `#16120e` walnut      | page background                    |
| `surface` / `surface-sunken` | `#fbf8f2` / `#ece5d7`  | `#1f1a15` / `#2a231c` | cards, inputs / skeletons, wells   |
| `ink` / `ink-muted`          | `#221c16` / `#645a4e`  | `#ede5d6` / `#b3a792` | text (muted ≥ 4.5:1 on paper)      |
| `accent`                     | `#8a2e1f` oxblood      | `#e08a6d` terracotta  | primary actions, links, focus ring |
| `success` `warning` `danger` | forest, ochre, brick   | lighter tints         | stock states, errors               |
| `cover-1…8`                  | deep bookcloth colours | same                  | generated fallback covers          |

Dark mode follows the system by default. An explicit choice (ThemeToggle) is stored in `localStorage` and applied by an inline `<head>` script before first paint, so there's no flash.

## Type

- **Fraunces** (serif, soft optical sizes): titles, headings, prices. `font-serif`
- **Instrument Sans**: interface and body text. `font-sans` (default)
- **IBM Plex Mono**: ISBNs, order numbers, request ids. `font-mono`

All loaded with `next/font` (self-hosted, `latin-ext` for German). Tailwind's default size scale; display sizes use `tracking-tight`.

## Shape, depth, motion

- Radii are small (`xs` 2px … `lg` 10px): books are rectangles. Only badges are round.
- `shadow-book`: a tight contact shadow plus a soft lift, used on every cover.
- Motion: 150–300ms, `ease-page` (`cubic-bezier(0.22, 1, 0.36, 1)`). Enter transitions use `starting:` (`@starting-style`), so no `@keyframes` are needed. Everything has `motion-reduce:` fallbacks.

## Rules

- Every style lives in its component file (CHECKLIST 1.5). Variants are a `const` map resolved with `cn()`.
- Money is formatted only by `PriceTag` / `formatCents` (`12,99 €`, "inkl. 7% MwSt. · zzgl. Versand"). No sale-price styling, ever (Buchpreisbindung).
- Covers are always 2:3. With no cover (or when Open Library is slow or down), `BookCover` draws title + author on a colour picked from the genre.
- Every data view has a skeleton (`Skeleton`/`SkeletonGroup`), an `ErrorState` with "Try again", and every list an `EmptyState`. Major sections are wrapped in `SectionErrorBoundary`.
- Overlays are native `<dialog>` (focus trap, Escape, inert background for free).
