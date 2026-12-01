"use client";

import { Fragment, useEffect, useRef } from "react";

import { useAuth } from "@/components/providers/AuthProvider";
import { Link, useShopPathname, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface NavLink {
  href: string;
  label: MessageKey;
}

/**
 * The account sections in groups (CHECKLIST §4.8): what you bought, your reading, and how
 * the account is set up. The overview stands above them, unnamed.
 */
export const ACCOUNT_GROUPS: { label: MessageKey | null; links: NavLink[] }[] = [
  { label: null, links: [{ href: routes.account(), label: "accountPage.overview" }] },
  {
    label: "accountNav.group.shopping",
    links: [
      { href: routes.accountOrders(), label: "accountPage.orders" },
      { href: routes.accountSpecialOrders(), label: "accountPage.specialOrders" },
      { href: routes.accountGiftCards(), label: "accountPage.giftCards" },
    ],
  },
  {
    label: "accountNav.group.library",
    links: [
      { href: routes.accountWishlist(), label: "accountPage.wishlist" },
      { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
      { href: routes.accountFollowing(), label: "accountPage.following" },
    ],
  },
  {
    label: "accountNav.group.settings",
    links: [
      { href: routes.accountAddresses(), label: "accountPage.addresses" },
      { href: routes.accountPaymentMethods(), label: "accountPage.paymentMethods" },
      { href: routes.accountData(), label: "accountPage.data" },
      { href: routes.accountSupport(), label: "accountPage.support" },
      { href: routes.accountSettings(), label: "accountPage.settings" },
    ],
  },
];

export const ACCOUNT_LINKS: NavLink[] = ACCOUNT_GROUPS.flatMap((g) => g.links);

/** Every account page starts with /account: the overview is active on its own only. */
export function isActiveLink(href: string, pathname: string): boolean {
  return href === routes.account() ? pathname === href : pathname.startsWith(href);
}

/**
 * The account sections. From `lg`: a sticky list beside the page, under group headings.
 * Below it (CHECKLIST §4.8): one row of tabs that scrolls sideways, the groups split by a
 * thin line (their names stay for screen readers), so the page starts right under it; the
 * current section is scrolled into view, and the row fades at the edge to show there's
 * more. Sign out sits in the header's account menu there.
 */
export function AccountNav() {
  const pathname = useShopPathname();
  const { signOut } = useAuth();
  const t = useT();
  const rowRef = useRef<HTMLDivElement>(null);

  // Below lg, bring the current tab into view (no-op beside the page, where nothing scrolls).
  useEffect(() => {
    const row = rowRef.current;
    const current = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !current || row.scrollWidth <= row.clientWidth) return;
    // The row is `relative`, so offsetLeft is measured from its start.
    row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label={t("accountNav.label")} className="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <p className="mb-2 hidden text-xs font-semibold tracking-wider text-ink-muted uppercase lg:block">
        {t("accountNav.label")}
      </p>
      <div
        ref={rowRef}
        className={cn(
          // Below lg: a scrolling row, edge to edge, fading out on the right.
          "relative -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)]",
          // From lg: the groups stacked beside the page.
          "lg:mx-0 lg:grid lg:items-stretch lg:gap-5 lg:overflow-visible lg:[mask-image:none] lg:px-0 lg:pb-0",
        )}
      >
        {ACCOUNT_GROUPS.map((group, i) => {
          const headingId = group.label ? `account-nav-${group.label.split(".").at(-1)}` : null;
          return (
            <Fragment key={group.label ?? "overview"}>
              {i > 0 && <span aria-hidden className="h-5 w-px shrink-0 bg-line-strong lg:hidden" />}
              <div
                role={headingId ? "group" : undefined}
                aria-labelledby={headingId ?? undefined}
                className="flex shrink-0 gap-1.5 lg:grid lg:gap-1"
              >
                {headingId && group.label && (
                  <p
                    id={headingId}
                    className="sr-only lg:not-sr-only lg:mb-1 lg:px-2 lg:text-xs lg:font-medium lg:text-ink-muted"
                  >
                    {t(group.label)}
                  </p>
                )}
                <ul className="flex gap-1.5 lg:grid lg:gap-1">
                  {group.links.map((link) => (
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
                </ul>
              </div>
            </Fragment>
          );
        })}
        {/* The extra space keeps the last tab clear of the fade. */}
        <span aria-hidden className="w-6 shrink-0 lg:hidden" />
      </div>
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-4 hidden w-full rounded-sm px-2 py-1.5 text-left text-sm text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring lg:block"
      >
        {t("accountPage.signOut")}
      </button>
    </nav>
  );
}
