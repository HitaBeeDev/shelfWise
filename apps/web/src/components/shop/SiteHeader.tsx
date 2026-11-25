import Link from "next/link";
import { Suspense } from "react";

import { routes } from "@/lib/routes";

import { AccountLink } from "./AccountLink";
import { CartButton } from "./CartButton";
import { DemoBadge } from "./DemoBanner";
import { HeaderSearch } from "./HeaderSearch";
import { LanguageSwitch } from "./LanguageSwitch";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75">
      <a
        href="#main"
        className="sr-only rounded-sm bg-ink px-3 py-2 text-sm text-paper focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link
          href={routes.home()}
          className="shrink-0 rounded-sm font-serif text-2xl font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          Shelfwise
        </Link>
        <DemoBadge className="-ml-1 sm:-ml-3" />
        <nav aria-label="Main" className="hidden sm:block">
          <Link
            href={routes.books()}
            className="rounded-sm px-2 py-1.5 text-sm font-medium text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
          >
            Browse
          </Link>
        </nav>
        <div className="flex min-w-0 flex-1 justify-end md:justify-center">
          {/* useSearchParams needs a Suspense boundary under Cache Components. */}
          <Suspense fallback={null}>
            <HeaderSearch className="hidden max-w-md md:flex" />
          </Suspense>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {/* Below md the header search is hidden; the search page has the full box. */}
          <Link
            href="/search"
            aria-label="Search"
            className="grid size-10 place-items-center rounded-sm text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring md:hidden"
          >
            <svg aria-hidden viewBox="0 0 20 20" className="size-5">
              <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path
                d="M13.5 13.5L17 17"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </Link>
          <LanguageSwitch className="mr-1 hidden sm:inline-flex" />
          <AccountLink />
          <CartButton />
        </div>
      </div>
    </header>
  );
}
