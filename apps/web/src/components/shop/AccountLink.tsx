"use client";

import { useAuth, useUser } from "@/components/providers/AuthProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useShopPathname, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";

import { navItemClass } from "./nav/nav-styles";
import { NavDisclosure } from "./nav/NavDisclosure";

function PersonIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0">
      <circle cx="10" cy="7" r="3.25" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M3.75 17c.9-3.1 3.3-4.75 6.25-4.75s5.35 1.65 6.25 4.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

const ACCOUNT_LINKS = [
  { href: routes.accountOrders(), label: "account.orders" },
  { href: routes.accountWishlist(), label: "account.wishlist" },
  { href: routes.accountAddresses(), label: "account.addresses" },
  { href: routes.accountSettings(), label: "account.settings" },
] as const satisfies readonly { href: string; label: MessageKey }[];

/**
 * The account entry. Signed out: a "Sign in" link. Signed in: a menu (click to open) with
 * orders, wishlist, addresses, settings, the admin for staff, and sign out. Below sm, and
 * from md to lg where the header also holds the nav and language switch, only the icon
 * shows; the words stay in the accessible label.
 */
export function AccountLink() {
  const { user, status, hasRole } = useUser();
  const { signOut } = useAuth();
  const t = useT();
  const pathname = useShopPathname();

  if (status === "loading") return <Skeleton className="h-4 w-14" />;

  if (!user) {
    return (
      <Link
        // Back to this page after signing in (CHECKLIST §4.7); from the sign-in pages
        // themselves, `safeNext` falls back to the account.
        href={routes.signIn(pathname)}
        className="flex h-11 items-center gap-1.5 rounded-sm px-2.5 text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
      >
        <PersonIcon />
        <span className="sr-only sm:not-sr-only md:sr-only lg:not-sr-only">
          {t("account.signIn")}
        </span>
      </Link>
    );
  }

  const firstName = user.name.split(" ")[0] ?? user.name;
  return (
    <NavDisclosure
      align="end"
      ariaLabel={t("account.menuFor", { name: firstName })}
      panelClassName="w-60"
      label={
        <>
          <PersonIcon />
          <span className="hidden max-w-24 truncate sm:inline md:hidden lg:inline">
            {firstName}
          </span>
        </>
      }
    >
      <p className="truncate px-3 pt-1 pb-2 text-xs text-ink-muted">{user.email}</p>
      <ul className="grid gap-0.5 border-t border-line pt-1">
        {ACCOUNT_LINKS.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className={navItemClass}>
              {t(label)}
            </Link>
          </li>
        ))}
        {hasRole("ADMIN") && (
          <li>
            <Link href={routes.admin.dashboard()} className={navItemClass}>
              {t("account.admin")}
            </Link>
          </li>
        )}
      </ul>
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-1 w-full rounded-sm border-t border-line px-3 py-2 text-left text-sm text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        {t("account.signOut")}
      </button>
    </NavDisclosure>
  );
}
