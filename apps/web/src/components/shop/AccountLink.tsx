"use client";

import { firstName } from "@/components/account/edition/EditionMasthead";
import { useAuth, useUser } from "@/components/providers/AuthProvider";
import { Arrow } from "@/components/shop/home/Arrow";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useShopPathname, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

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

function SignOutIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0">
      <path
        d="M8 4H4v12h4M12 6.5 15.5 10 12 13.5M15.5 10H8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="square"
      />
    </svg>
  );
}

/**
 * The menu's sections: a few everyday ways in (the overview reaches everything else).
 * Orders follow the library in the same section, set a little apart in an unlabelled
 * list: one link doesn't earn its own heading, and it isn't part of the library.
 */
const MENU_SECTIONS = [
  [
    {
      label: "accountNav.group.library",
      links: [
        { href: routes.accountWishlist(), label: "accountPage.wishlist" },
        { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
      ],
    },
    { label: null, links: [{ href: routes.accountOrders(), label: "accountPage.orders" }] },
  ],
  [
    {
      label: "accountMenu.group.account",
      links: [
        { href: routes.accountAddresses(), label: "accountPage.addresses" },
        { href: routes.accountSettings(), label: "accountPage.settings" },
      ],
    },
  ],
] as const satisfies readonly (readonly {
  label: MessageKey | null;
  links: readonly { href: string; label: MessageKey }[];
}[])[];

/** A row in the menu: 34px, regular 15px, a quiet sunken wash on hover and keyboard focus. */
const rowClass =
  "flex h-[2.125rem] items-center px-5 text-[0.9375rem] text-ink transition-colors duration-150 ease-page hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none";

/** The small tracked capitals above each group. */
const groupLabelClass =
  "px-5 pt-0.5 pb-0.5 text-[0.6875rem] font-semibold tracking-[0.14em] text-ink-muted uppercase";

/**
 * The account entry. Signed out: a "Sign in" link. Signed in: the reader's club, a menu
 * (click to open) on warm paper that greets the reader by first name, leads to the
 * Reader's Edition (/account) with a midnight "My account" action, then the library,
 * orders, addresses, settings, the admin for staff, and sign out. No email address: the
 * menu is often on screen while the shop is demonstrated. Below sm, and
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

  const name = firstName(user.name) ?? user.name;
  return (
    <NavDisclosure
      align="end"
      tone="paper"
      ariaLabel={t("account.menuFor", { name })}
      // On a short window the menu scrolls inside itself rather than running off the page.
      panelClassName="w-[17rem] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain"
      label={
        <>
          <PersonIcon />
          <span className="hidden max-w-24 truncate sm:inline md:hidden lg:inline">{name}</span>
        </>
      }
    >
      <div className="px-5 pt-4 pb-4">
        <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-ink-muted uppercase">
          {t("accountMenu.kicker")}
        </p>
        {/* "Hi," in the grotesk, the name in the italic serif, the vermilion full stop.
            A long name steps down a size, then truncates; the full name stays in the title. */}
        <p
          title={name}
          className={cn(
            "mt-1 flex min-w-0 items-baseline leading-[1.15] tracking-[-0.03em] text-ink",
            name.length > 10 ? "text-[1.375rem]" : "text-[1.75rem]",
          )}
        >
          <span className="shrink-0 pr-[0.22em] font-bold">{t("accountMenu.hi")}</span>
          <em className="min-w-0 truncate pr-[0.06em] font-editorial font-normal tracking-normal italic">
            {name}
          </em>
          <span aria-hidden className="shrink-0 font-editorial text-vermilion">
            .
          </span>
        </p>
        <Link
          href={routes.account()}
          // Midnight with ivory type (13:1), the Reader's Edition's lead colour, in both themes.
          className="group/acct mt-3 flex h-10 items-center justify-between bg-[#202940] px-4 text-[0.9375rem] font-medium text-[#f3f0e7] transition-colors duration-150 hover:bg-[#2a3552] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {t("accountMenu.myAccount")}
          <Arrow className="transition-transform duration-(--motion-fast) ease-page group-hover/acct:translate-x-1 group-focus-visible/acct:translate-x-1 motion-reduce:transition-none" />
        </Link>
      </div>

      {MENU_SECTIONS.map((section, i) => (
        <div key={i} className="border-t border-line py-2">
          {section.map((group, j) => (
            <div key={group.label ?? j} className={cn(j > 0 && "mt-1")}>
              {group.label && <p className={groupLabelClass}>{t(group.label)}</p>}
              <ul>
                {group.links.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className={rowClass}>
                      {t(label)}
                    </Link>
                  </li>
                ))}
                {group.label === "accountMenu.group.account" && hasRole("ADMIN") && (
                  <li>
                    <Link href={routes.admin.dashboard()} className={rowClass}>
                      {t("account.admin")}
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>
      ))}

      <div className="border-t border-line py-1">
        <button
          type="button"
          onClick={() => void signOut()}
          className={cn(rowClass, "w-full justify-between text-ink-muted hover:text-ink")}
        >
          {t("account.signOut")}
          <SignOutIcon />
        </button>
      </div>
    </NavDisclosure>
  );
}
