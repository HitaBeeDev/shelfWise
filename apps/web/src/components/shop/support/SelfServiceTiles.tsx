import { Link, T } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";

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
 * §4.11): where an order is, returning a book, ordering one the shop doesn't list. Each
 * goes straight to the page that does it (sign-in first when needed); the form stays
 * below for everything else.
 */
export function SelfServiceTiles() {
  return (
    <nav aria-labelledby="self-service" className="grid gap-3">
      <h2 id="self-service" className="text-sm font-medium text-ink">
        <T k="selfService.heading" />
      </h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {TILES.map((tile) => (
          <li key={tile.title}>
            <Link
              href={tile.href}
              className="grid h-full content-start gap-1 rounded-md border border-line bg-surface p-4 transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="font-medium text-ink">
                <T k={tile.title} />
              </span>
              <span className="text-sm text-ink-muted">
                <T k={tile.text} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
