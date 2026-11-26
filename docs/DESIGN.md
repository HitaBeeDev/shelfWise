# Shelfwise — Design direction

Living style guide: run `pnpm dev` and open **`/design`** (dev only).

## Feel: an independent bookshop's reading room

Modern editorial luxury plus an intelligent digital product. Warm ivory, editorial ink, oxblood, and electric indigo for discovery. Calm and text-first: the books (covers, titles) supply the colour, the interface stays quiet around them. No gradients, no glass, no pill buttons; the one glow is `shadow-glow` around smart search.

## Colour

Two identities in one brand. **Oxblood is the bookshop**: brand, primary actions, selection. **Indigo is the intelligence**: search interpretation, match reasons, recommendations, the smart-search glow. Indigo is never a second button colour, and success / warning / danger only ever mean state. Neutrals dominate so the covers supply the colour.

**Rhythm.** The home page alternates full-width bands (`home/Band.tsx`): ivory for the hero and what's popular, warm charcoal for editorial discovery, ivory for how matching works, sand for browsing, ivory for genres and shop facts. Any element with `data-theme="dark"` flips every token inside it, so dark bands and the hero's search panel reuse ordinary components.

Contrast (WCAG AA, checked): warm stone on ivory 5.3:1, on sand 4.7:1 · indigo on ivory 6.7:1 · forest 5.0:1 · bronze 5.6:1 · dark: muted 9.0:1, oxblood 6.1:1, indigo 7.7:1 on charcoal.

Semantic tokens only (`bg-paper`, `text-ink`, `bg-accent`, …). The default Tailwind palette is switched off in `@theme`, so off-palette colours can't creep in.

| Token                        | Light                                     | Dark                    | Use                                             |
| ---------------------------- | ----------------------------------------- | ----------------------- | ----------------------------------------------- |
| `paper`                      | `#f6f1e7` warm ivory                      | `#171513` warm charcoal | page background                                 |
| `surface` / `surface-sunken` | `#faf8f3` / `#ede6da`                     | `#24201e` / `#302a26`   | cards, inputs / elevated, skeletons, wells      |
| `sand`                       | `#ece5d8` soft sand                       | `#1f1c19`               | alternate section bands                         |
| `ink` / `ink-muted`          | `#221c16` / `#6d625b` stone               | `#f6f1e7` / `#bfb5a8`   | text                                            |
| `accent`                     | `#8a2e1f` oxblood                         | `#e07767`               | the shop: brand, primary actions, links, focus  |
| `discovery`                  | `#4c42b8` electric indigo                 | `#a7a0e9`               | the intelligence: interpretation, reasons, glow |
| `success` `warning` `danger` | `#187558` forest, `#885400` bronze, brick | lighter tints           | state only: stock, errors                       |
| `cover-1…8`                  | deep bookcloth colours                    | same                    | generated fallback covers                       |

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
