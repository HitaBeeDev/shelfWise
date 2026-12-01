"use client";

import { useAuth } from "@/components/providers/AuthProvider";
import { Link, useShopPathname, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const LINKS: { href: string; label: MessageKey }[] = [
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

export function AccountNav() {
  const pathname = useShopPathname();
  const { signOut } = useAuth();
  const t = useT();
  return (
    <nav
      aria-label={t("accountNav.label")}
      className="grid content-start gap-1 lg:sticky lg:top-24"
    >
      <p className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">
        {t("accountNav.label")}
      </p>
      {LINKS.map((link) => {
        // Every account page starts with /account: the overview is active on its own only.
        const active =
          link.href === routes.account() ? pathname === link.href : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-sm px-2 py-1.5 text-sm text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring",
              "aria-[current=page]:bg-ink aria-[current=page]:text-paper",
            )}
          >
            {t(link.label)}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-2 rounded-sm px-2 py-1.5 text-left text-sm text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        {t("accountPage.signOut")}
      </button>
    </nav>
  );
}
