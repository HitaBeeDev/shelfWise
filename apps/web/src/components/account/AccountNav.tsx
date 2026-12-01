"use client";

import { useEffect, useRef } from "react";

import { useAuth } from "@/components/providers/AuthProvider";
import { Link, useShopPathname, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export const ACCOUNT_LINKS: { href: string; label: MessageKey }[] = [
  { href: routes.account(), label: "accountPage.overview" },
  { href: routes.accountOrders(), label: "accountPage.orders" },
  { href: routes.accountWishlist(), label: "accountPage.wishlist" },
  { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
  { href: routes.accountFollowing(), label: "accountPage.following" },
  { href: routes.accountSpecialOrders(), label: "accountPage.specialOrders" },
  { href: routes.accountAddresses(), label: "accountPage.addresses" },
  { href: routes.accountPaymentMethods(), label: "accountPage.paymentMethods" },
  { href: routes.accountGiftCards(), label: "accountPage.giftCards" },
  { href: routes.accountSupport(), label: "accountPage.support" },
  { href: routes.accountSettings(), label: "accountPage.settings" },
];

/** Every account page starts with /account: the overview is active on its own only. */
export function isActiveLink(href: string, pathname: string): boolean {
  return href === routes.account() ? pathname === href : pathname.startsWith(href);
}

/**
 * The account sections. From `lg`: a sticky list beside the page. Below it (CHECKLIST
 * §4.8): one row of tabs that scrolls sideways, so the page starts right under it instead
 * of after eleven links; the current section is scrolled into view, and the row fades at
 * the edge to show there's more. Sign out sits in the header's account menu there.
 */
export function AccountNav() {
  const pathname = useShopPathname();
  const { signOut } = useAuth();
  const t = useT();
  const listRef = useRef<HTMLUListElement>(null);

  // Below lg, bring the current tab into view (no-op beside the page, where nothing scrolls).
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label={t("accountNav.label")} className="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <p className="mb-2 hidden text-xs font-semibold tracking-wider text-ink-muted uppercase lg:block">
        {t("accountNav.label")}
      </p>
      <ul
        ref={listRef}
        className={cn(
          // Below lg: a scrolling row, edge to edge, fading out on the right.
          "-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)]",
          // From lg: the list beside the page.
          "lg:mx-0 lg:grid lg:gap-1 lg:overflow-visible lg:[mask-image:none] lg:px-0 lg:pb-0",
        )}
      >
        {ACCOUNT_LINKS.map((link) => (
          <li key={link.href} className="shrink-0">
            <Link
              href={link.href}
              aria-current={isActiveLink(link.href, pathname) ? "page" : undefined}
              className={cn(
                "block rounded-full border border-line px-3 py-1.5 text-sm whitespace-nowrap text-ink",
                "hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                "aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper",
                "lg:rounded-sm lg:border-0 lg:px-2",
              )}
            >
              {t(link.label)}
            </Link>
          </li>
        ))}
        {/* The extra space keeps the last tab clear of the fade. */}
        <li aria-hidden className="w-6 shrink-0 lg:hidden" />
      </ul>
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-2 hidden w-full rounded-sm px-2 py-1.5 text-left text-sm text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring lg:block"
      >
        {t("accountPage.signOut")}
      </button>
    </nav>
  );
}
