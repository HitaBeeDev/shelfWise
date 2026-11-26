# Shelfwise — Design direction

Living style guide: run `pnpm dev` and open **`/design`** (dev only).

## Feel: an independent bookshop's reading room

Warm uncoated paper, ink, bookcloth colours. Calm and text-first: the books (covers, titles) supply the colour, the interface stays quiet around them. No gradients, no glass, no pill buttons.

## Colour

Semantic tokens only (`bg-paper`, `text-ink`, `bg-accent`, …). The default Tailwind palette is switched off in `@theme`, so off-palette colours can't creep in.

| Token                          | Light                         | Dark                  | Use                                               |
| ------------------------------ | ----------------------------- | --------------------- | ------------------------------------------------- |
| `paper`                        | `#f6f1e7` warm paper          | `#16120e` walnut      | page background                                   |
| `surface` / `surface-sunken`   | `#fbf8f2` / `#ece5d7`         | `#1f1a15` / `#2a231c` | cards, inputs / skeletons, wells                  |
| `ink` / `ink-muted`            | `#221c16` / `#645a4e`         | `#ede5d6` / `#b3a792` | text (muted ≥ 4.5:1 on paper)                     |
| `accent`                       | `#8a2e1f` oxblood             | `#e08a6d` terracotta  | primary actions, links, focus ring                |
| `success` `warning` `danger`   | forest, ochre, brick          | lighter tints         | stock states, errors                              |
| `cover-1…8`                    | deep bookcloth colours        | same                  | generated fallback covers                         |
| `highlight` / `highlight-soft` | `#e8b64c` / `#f2d58a` saffron | same / `#6b4f12`      | strict chips on the stage / marker behind ink     |
| `stage*`                       | `#1d1814` reading-lamp dark   | `#0f0c09`             | the hero's live search panel, dark in both themes |

Dark mode follows the system by default. An explicit choice (ThemeToggle) is stored in `localStorage` and applied by an inline `<head>` script before first paint, so there's no flash.

## Type

- **Fraunces** (serif, soft optical sizes): titles, headings, prices. `font-serif`
- **Instrument Sans**: interface and body text. `font-sans` (default)
- **IBM Plex Mono**: ISBNs, order numbers, request ids. `font-mono`

All loaded with `next/font` (self-hosted, `latin-ext` for German). Tailwind's default size scale; display sizes use `tracking-tight`.

## Shape, depth, motion

- Radii are small (`xs` 2px … `lg` 10px): books are rectangles. Only badges are round.
- `shadow-book`: a tight contact shadow plus a soft lift, used on every cover.
- Motion uses one token scale, never a raw number: `duration-(--motion-press)` 140ms (buttons), `--motion-hover` 200ms (hover, focus), `--motion-menu` 200ms (dropdowns), `--motion-drawer` 300ms (drawers, dialogs), `--motion-results` 360ms (results, filtered lists), `--motion-hero` 600ms (the hero entrance), `--motion-stagger` 70ms between list items. Easing: `ease-page` for movement, `ease-emphasis` for things arriving. Animate `translate`, `scale` and `opacity` only.
- Enter transitions use `starting:` (`@starting-style`), so no `@keyframes` are needed. Under `prefers-reduced-motion` every motion token collapses to ~0 in `globals.css`, so components need no special case; anything that autoplays also checks `usePrefersReducedMotion` and has a pause button.

## Rules

- Every style lives in its component file (CHECKLIST 1.5). Variants are a `const` map resolved with `cn()`.
- Money is formatted only by `PriceTag` / `formatCents` (`12,99 €`, "inkl. 7% MwSt. · zzgl. Versand"). No sale-price styling, ever (Buchpreisbindung).
- Covers are always 2:3. With no cover (or when Open Library is slow or down), `BookCover` draws title + author on a colour picked from the genre.
- Every data view has a skeleton (`Skeleton`/`SkeletonGroup`), an `ErrorState` with "Try again", and every list an `EmptyState`. Major sections are wrapped in `SectionErrorBoundary`.
- Overlays are native `<dialog>` (focus trap, Escape, inert background for free).
