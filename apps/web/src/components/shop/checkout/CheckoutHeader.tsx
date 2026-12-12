import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { LanguageSwitch } from "../LanguageSwitch";
import { Wordmark } from "../nav/Wordmark";

/**
 * No navigation, search or account menu while paying; the footer keeps legal, help and
 * contact in reach.
 */
export function CheckoutHeader() {
  return (
    <header className="border-b border-line print:hidden">
      <a
        href="#main"
        className="sr-only rounded-sm bg-ink px-3 py-2 text-sm text-paper focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        <T k="skip.toContent" />
      </a>
      <div className="mx-auto flex h-16 w-full max-w-shell items-center gap-4 px-6 md:px-12 xl:px-16">
        <Link
          href={routes.home()}
          aria-label="Shelfwise"
          className="shrink-0 text-[1.75rem] text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Wordmark />
        </Link>
        <span aria-hidden className="h-5 w-px bg-line-strong max-sm:hidden" />
        <span className="text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase max-sm:hidden">
          <T k="checkoutPage.kicker" />
        </span>
        <div className="ml-auto flex items-center gap-4 sm:gap-6">
          <Link
            href={routes.cart()}
            className="group inline-flex items-center gap-1.5 text-sm whitespace-nowrap text-ink underline decoration-ink/25 underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink max-sm:size-11 max-sm:justify-center max-sm:text-lg max-sm:no-underline"
          >
            <span
              aria-hidden
              className="transition-[translate] duration-(--motion-fast) ease-page group-hover:-translate-x-0.5 motion-reduce:transition-none"
            >
              ←
            </span>
            {/* Phones: the arrow alone; the words stay for screen readers. */}
            <span className="max-sm:sr-only">
              <T k="checkoutPage.backToBag" />
            </span>
          </Link>
          <LanguageSwitch />
        </div>
      </div>
    </header>
  );
}
