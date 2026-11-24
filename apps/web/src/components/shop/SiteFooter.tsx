import Link from "next/link";

import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { routes } from "@/lib/routes";

const linkClass =
  "rounded-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface-sunken/40">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
        <div className="grid content-start gap-2">
          <p className="font-serif text-xl text-ink">Shelfwise</p>
          <p className="max-w-sm text-ink-muted">
            English and German books, found by describing them. A portfolio demo shop: no real
            orders are shipped.
          </p>
        </div>
        <nav aria-label="Shop" className="grid content-start gap-2">
          <Link href={routes.books()} className={linkClass}>
            Browse all books
          </Link>
          <Link href={routes.prices()} className={linkClass}>
            Prices &amp; shipping
          </Link>
          <Link href={routes.giftCards()} className={linkClass}>
            Gift cards
          </Link>
          <Link href={routes.support()} className={linkClass}>
            Contact us
          </Link>
          <Link href={routes.accountSpecialOrders()} className={linkClass}>
            Order a book we don&apos;t have
          </Link>
        </nav>
        <nav aria-label="Legal" className="grid content-start gap-2">
          <Link href={routes.impressum()} className={linkClass}>
            Impressum
          </Link>
          <Link href={routes.privacy()} className={linkClass}>
            Datenschutz
          </Link>
          <Link href={routes.withdrawal()} className={linkClass}>
            Widerrufsrecht
          </Link>
        </nav>
      </div>
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-line px-4 py-4 text-xs text-ink-muted sm:px-6">
        <p>
          Book data and covers from{" "}
          <a href="https://openlibrary.org" className={linkClass} rel="noopener">
            Open Library
          </a>
          .
        </p>
        <ThemeToggle />
      </div>
    </footer>
  );
}
