import { Link, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";

import { Arrow } from "../home/Arrow";

const TILES: { href: string; title: MessageKey; text: MessageKey }[] = [
  {
    href: routes.accountOrders(),
    title: "selfService.where.title",
    text: "selfService.where.text",
  },
  {
    href: routes.accountOrders(),
    title: "selfService.return.title",
    text: "selfService.return.text",
  },
  {
    href: routes.accountSpecialOrders(),
    title: "selfService.order.title",
    text: "selfService.order.text",
  },
];

/**
 * ★ The three things most people write in about, answered before the form (CHECKLIST
 * §4.11): where an order is, returning a book, ordering one the shop doesn't list. A
 * plain index: one row each, the title, a line on how it works (guests included), and an
 * arrow that moves 4px on hover or focus. Each goes straight to the page that does it
 * (sign-in first when needed); the form stays below for everything else.
 */
export function SelfServiceTiles() {
  return (
    <nav aria-labelledby="self-service" className="grid gap-2">
      <h2
        id="self-service"
        className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase"
      >
        <T k="selfService.heading" />
      </h2>
      <ul className="border-t border-ink">
        {TILES.map((tile) => (
          <li key={tile.title} className="border-b border-ink/15">
            <Link
              href={tile.href}
              className="group/row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-0.5 px-2 py-3.5 transition-[background-color] duration-[170ms] ease-page hover:bg-ink/[0.04] focus-visible:bg-ink/[0.04] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
            >
              <span className="text-base font-medium text-ink">
                <T k={tile.title} />
              </span>
              <Arrow className="row-span-2 size-3.5 text-ink transition-[translate] duration-[170ms] ease-page group-hover/row:translate-x-1 group-focus-visible/row:translate-x-1 motion-reduce:transition-none" />
              <span className="text-[0.8125rem] leading-relaxed text-ink-muted">
                <T k={tile.text} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
