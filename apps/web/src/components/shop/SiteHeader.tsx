import { Suspense } from "react";

import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { AccountLink } from "./AccountLink/AccountLink";
import { CartButton } from "./CartButton/CartButton";
import { HeaderSearch } from "./HeaderSearch";
import { LanguageSwitch } from "./LanguageSwitch";
import { HeaderShell } from "./nav/HeaderShell";
import { MobileMenu } from "./nav/MobileMenu";
import { MobileMenuSections } from "./nav/ShopNav/MobileMenuSections";
import { ShopNav } from "./nav/ShopNav/ShopNav";
import { Wordmark } from "./nav/Wordmark";

export function SiteHeader() {
  return (
    <HeaderShell>
      <a
        href="#main"
        className="sr-only rounded-sm bg-ink px-3 py-2 text-sm text-paper focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        <T k="skip.toContent" />
      </a>
      <div
        data-enter="nav"
        className="relative mx-auto flex h-[4.5rem] w-full max-w-shell items-center gap-3 px-6 max-[22.5rem]:gap-1 max-[22.5rem]:px-4 sm:gap-6 md:gap-3 md:px-12 lg:gap-8 xl:px-16"
      >
        <Link
          href={routes.home()}
          aria-label="Shelfwise"
          className="shrink-0 origin-left rounded-xs text-[2rem] text-ink transition-[scale] duration-(--motion-hover) ease-page group-data-scrolled/header:scale-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring max-[22.5rem]:text-[1.625rem]"
        >
          <Wordmark />
        </Link>
        <ShopNav className="hidden md:block" />
        <div className="flex min-w-0 flex-1 justify-end md:justify-center">
          {/* useSearchParams needs a Suspense boundary under Cache Components. */}
          <Suspense fallback={null}>
            <HeaderSearch className="hidden max-w-sm lg:flex" />
          </Suspense>
        </div>
        <div className="flex shrink-0 items-center sm:gap-1">
          {/* Below lg the header search is hidden; the search page has the full box. */}
          <Link
            href="/search"
            className="grid size-10 place-items-center rounded-sm text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
          >
            <span className="sr-only">
              <T k="nav.search" />
            </span>
            <svg aria-hidden viewBox="0 0 20 20" className="size-5">
              <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path
                d="M13.5 13.5L17 17"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </Link>
          {/* From md (tablets) up; below md it's in the mobile menu. */}
          <LanguageSwitch className="mr-1 hidden md:inline-flex" />
          <AccountLink />
          <CartButton />
          <MobileMenu
            className="md:hidden"
            sections={
              <Suspense fallback={null}>
                <MobileMenuSections />
              </Suspense>
            }
          />
        </div>
      </div>
    </HeaderShell>
  );
}
