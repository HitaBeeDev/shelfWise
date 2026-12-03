"use client";

import type { CSSProperties } from "react";

import { Link, useShopPathname, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { Arrow } from "../home/Arrow";
import { isCatalogPath } from "../nav/catalog-search";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The empty cart's entrance, about 600ms with the phases overlapping: the four spines
 * rise 8px into place 40ms apart (320ms), the heading is unmasked upwards (400ms, from
 * 80ms), then the line and the button rise 5px (220ms, from 260ms and 320ms). Once; no
 * movement after that.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-es-spine] { animation: es-rise 320ms ${EASE} backwards; animation-delay: calc(var(--k) * 40ms); }
  [data-es-title] { animation: es-mask 400ms ${EASE} 80ms backwards; }
  [data-es-text] { animation: es-soft 220ms ${EASE} 260ms backwards; }
  [data-es-cta] { animation: es-soft 220ms ${EASE} 320ms backwards; }
}
@keyframes es-rise { from { opacity: 0; translate: 0 8px; } }
@keyframes es-mask { from { clip-path: inset(100% 0 0 0); translate: 0 0.4em; } to { clip-path: inset(-0.2em); translate: 0 0; } }
@keyframes es-soft { from { opacity: 0; translate: 0 5px; } }
`;

/** Four spines on a shelf, each its own shape and colour from the palette. Decorative. */
const SPINES = [
  { x: 14, y: 22, w: 13, h: 46, fill: "var(--ink)", band: "var(--lime)" },
  { x: 29, y: 14, w: 15, h: 54, fill: "var(--vermilion)", band: "var(--paper)" },
  { x: 46, y: 26, w: 11, h: 42, fill: "var(--lime)", band: "var(--ink)" },
] as const;

/**
 * ★ The drawer's empty cart: no card around it, a small shelf of four book spines (one
 * leaning), "An empty shelf." in the italic serif, one line, and a full-width black
 * button. In the catalog the button just closes the drawer, so the reader is back where
 * they were, filters and scroll position kept; elsewhere it goes to the catalog.
 */
export function EmptyShelf({ onClose }: { onClose?: () => void }) {
  const t = useT();
  const inCatalog = isCatalogPath(useShopPathname());
  const cta =
    "group/cta flex h-12 w-full items-center justify-between gap-4 bg-[#171714] px-5 text-[0.8125rem] font-medium tracking-[0.06em] text-[#f3f0e7] uppercase transition-colors duration-[170ms] ease-page hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.985] motion-reduce:transition-none";
  const label = (
    <>
      {t("cartDrawer.explore")}
      <Arrow className="size-3.5 text-lime transition-[translate] duration-[170ms] ease-page group-hover/cta:translate-x-1 motion-reduce:transition-none" />
    </>
  );

  return (
    <div className="grid content-start gap-4 pt-10 pb-8">
      <style href="empty-shelf" precedence="default">
        {CSS}
      </style>
      <svg aria-hidden viewBox="0 0 96 72" className="h-16 w-auto justify-self-start">
        {SPINES.map((s, k) => (
          <g key={k} data-es-spine="" style={{ "--k": k } as CSSProperties}>
            <rect x={s.x} y={s.y} width={s.w} height={s.h} fill={s.fill} />
            <rect x={s.x} y={s.y + 7} width={s.w} height="3" fill={s.band} />
          </g>
        ))}
        {/* The fourth leans on the third. */}
        <g data-es-spine="" style={{ "--k": 3 } as CSSProperties}>
          <rect
            x="63"
            y="24"
            width="12"
            height="44"
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth="1.5"
            transform="rotate(-8 75 68)"
          />
        </g>
        <path d="M4 68.75h88" stroke="var(--ink)" strokeWidth="1.5" />
      </svg>
      <h3 data-es-title="" className="font-editorial text-[2rem] leading-[1.05] text-ink italic">
        {t("cartDrawer.empty")}
      </h3>
      <p data-es-text="" className="max-w-[30ch] text-[0.9375rem] leading-relaxed text-ink-muted">
        {t("cartDrawer.emptyHint")}
      </p>
      <div data-es-cta="" className="mt-2">
        {inCatalog && onClose ? (
          <button type="button" onClick={onClose} className={cta}>
            {label}
          </button>
        ) : (
          <Link href={routes.books()} onClick={onClose} className={cta}>
            {label}
          </Link>
        )}
      </div>
    </div>
  );
}
