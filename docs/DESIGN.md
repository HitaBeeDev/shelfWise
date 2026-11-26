# Shelfwise — Design direction

Living style guide: run `pnpm dev` and open **`/design`** (dev only).

## Feel: contemporary literary commerce

Between an independent cultural magazine and a high-end retail product: bright, product-led, interactive. The covers supply the personality; the interface stays white and quiet around them. Not a beige vintage library, not an AI dashboard. No gradients, no glass.

## Colour

Gallery White + Graphite + Cobalt. White and near-white carry 80–85% of the interface, graphite is type and structure, **cobalt is the one interactive accent** (actions, focus, selection, meaningful links; `discovery` is an alias of it). Periwinkle and apricot are rare editorial surfaces, never buttons. Green, bronze and red only ever mean state.

| Token                        | Light                                         | Dark                     | Use                                 |
| ---------------------------- | --------------------------------------------- | ------------------------ | ----------------------------------- |
| `paper`                      | `#f8f8f5` gallery white                       | `#111215` graphite night | page background                     |
| `surface` / `surface-sunken` | `#ffffff` / `#f0f0ec`                         | `#1b1d21` / `#26292e`    | cards, inputs / wells, skeletons    |
| `ink` / `ink-muted`          | `#17191d` graphite / `#5d6268` cool gray      | `#f2f2ee` / `#a1a6ae`    | text                                |
| `line` / `line-strong`       | `#dddfe2` / `#c4c7cc`                         | `#2e3137` / `#454951`    | dividers, outlines                  |
| `accent` (= `discovery`)     | `#2b46ea` electric cobalt                     | `#8c9bff`                | actions, focus, selection, links    |
| `accent-soft`                | `#edefff` soft periwinkle                     | `#1e2342`                | discovery surfaces, selected states |
| `apricot`                    | `#ffe4d1` soft apricot                        | `#3a2a20`                | occasional editorial surface        |
| `success` `warning` `danger` | `#296b50` forest, `#885400` bronze, `#b42318` | lighter tints            | state only: stock, errors           |
| `cover-1…8`                  | deep bookcloth colours                        | same                     | generated fallback covers           |

Contrast (WCAG AA, checked): cool gray on gallery white 5.8:1, on periwinkle 5.4:1, on apricot 5.1:1 · cobalt on gallery white 6.2:1, white on cobalt 6.6:1 · forest 6.0:1 · bronze 6.0:1 · dark: muted 7.7:1, cobalt 7.4:1.

Dark mode is designed, not inverted (graphite, never pure black). It follows the system by default; an explicit choice (ThemeToggle) is stored in `localStorage` and applied by an inline `<head>` script before first paint. Any element with `data-theme="dark"` flips every token inside it.

## Type

- **Fraunces** (serif, soft optical sizes): titles, headings, prices. `font-serif`
- **Geist**: interface and body text: navigation, product data, prices, buttons. `font-sans` (default)
- **IBM Plex Mono**: ISBNs, order numbers, request ids. `font-mono`

All loaded with `next/font` (self-hosted, `latin-ext` for German). Tailwind's default size scale; display sizes use `tracking-tight`.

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
