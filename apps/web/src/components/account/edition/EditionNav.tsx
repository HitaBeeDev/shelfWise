"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";

import { isActiveLink } from "@/components/account/AccountNav";
import { useAuth } from "@/components/providers/AuthProvider";
import { navItemClass } from "@/components/shop/nav/nav-styles";
import { NavDisclosure } from "@/components/shop/nav/NavDisclosure";
import { Link, useShopPathname, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** The reader's sections: what the edition is about. */
const READER_LINKS = [
  { href: routes.account(), label: "accountPage.overview" },
  { href: routes.accountWishlist(), label: "accountPage.wishlist" },
  { href: routes.accountBookshelf(), label: "accountPage.bookshelf" },
  { href: routes.accountFollowing(), label: "accountPage.following" },
  { href: routes.accountOrders(), label: "accountPage.orders" },
] as const satisfies readonly { href: string; label: MessageKey }[];

/** The administrative ones, behind "Account settings". */
const SETTINGS_LINKS = [
  { href: routes.accountGiftCards(), label: "accountPage.giftCards" },
  { href: routes.accountAddresses(), label: "accountPage.addresses" },
  { href: routes.accountPaymentMethods(), label: "accountPage.paymentMethods" },
  { href: routes.accountData(), label: "accountPage.data" },
  { href: routes.accountSupport(), label: "accountPage.support" },
  { href: routes.accountSettings(), label: "accountPage.settings" },
] as const satisfies readonly { href: string; label: MessageKey }[];

/** Every destination this index reaches (tests: nothing the sidebar had goes missing). */
export const EDITION_DESTINATIONS = [...READER_LINKS, ...SETTINGS_LINKS].map((l) => l.href);

/**
 * ★ The edition's index: one horizontal row of the reader's sections on hairline rules,
 * with the administrative pages folded into an "Account settings" menu (a disclosure:
 * button, aria-expanded, Escape returns focus) together with Sign out.
 *
 * One thin vermilion underline marks the current section. It is a single element that
 * travels (shared layout, 280ms): it follows the pointer or keyboard focus across the
 * row as a preview, and settles back under the current section when they leave. Below
 * 640px the row scrolls sideways under the menu button, so every destination stays one
 * tap away.
 */
export function EditionNav() {
  const t = useT();
  const pathname = useShopPathname();
  const { signOut } = useAuth();
  const rowRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLLIElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  // On an administrative page, "Account settings" is the current section.
  const inSettings = SETTINGS_LINKS.some((l) => isActiveLink(l.href, pathname));
  const target = preview ?? READER_LINKS.find((l) => isActiveLink(l.href, pathname))?.href;

  const measure = useCallback(() => {
    const bar = barRef.current;
    const el = rowRef.current?.querySelector<HTMLElement>(`[data-href="${target}"]`);
    if (!bar) return;
    // Written to the element (no re-render); the 12px is the links' own padding.
    bar.style.opacity = el ? "1" : "0";
    if (el) {
      bar.style.translate = `${el.offsetLeft + 12}px 0`;
      bar.style.scale = `${Math.max(el.offsetWidth - 24, 0)} 1`;
      // Placed without travelling the first time; it glides from then on.
      if (!("placed" in bar.dataset)) requestAnimationFrame(() => (bar.dataset.placed = ""));
    }
  }, [target]);

  useLayoutEffect(() => {
    measure();
    // Fonts arriving or the window resizing change the words' widths.
    const ro = new ResizeObserver(measure);
    if (rowRef.current) ro.observe(rowRef.current);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <nav aria-label={t("accountNav.label")} className="flex items-stretch border-y border-ink">
      <ul
        ref={rowRef}
        onPointerLeave={() => setPreview(null)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setPreview(null);
        }}
        className={cn(
          "relative -ml-3 flex min-w-0 flex-1 overflow-x-auto",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] sm:[mask-image:none]",
        )}
      >
        {READER_LINKS.map((link) => (
          <li key={link.href} className="shrink-0">
            <Link
              href={link.href}
              data-href={link.href}
              aria-current={isActiveLink(link.href, pathname) ? "page" : undefined}
              onPointerEnter={() => setPreview(link.href)}
              onFocus={() => setPreview(link.href)}
              className={cn(
                "flex h-12 items-center px-3 text-sm whitespace-nowrap text-ink-muted transition-colors duration-(--motion-fast) ease-page sm:text-[0.9375rem]",
                "hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
              )}
            >
              {t(link.label)}
            </Link>
          </li>
        ))}
        <li aria-hidden className="w-6 shrink-0 sm:hidden" />
        <li
          ref={barRef}
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 h-0.5 w-px origin-left bg-vermilion opacity-0 duration-[280ms] ease-page data-placed:transition-[translate,scale] motion-reduce:transition-none"
        />
      </ul>

      <div className="relative flex shrink-0 items-center border-l border-line pl-2 sm:border-0 sm:pl-0">
        {inSettings && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute right-2 bottom-0 left-4 h-0.5 bg-vermilion sm:right-3 sm:left-3",
              "transition-opacity duration-(--motion-fast) ease-page",
              preview ? "opacity-0" : "opacity-100",
            )}
          />
        )}
        <NavDisclosure
          align="end"
          panelClassName="w-64"
          buttonClassName={cn(
            "h-12 rounded-none px-2 text-sm font-medium hover:bg-transparent aria-expanded:bg-transparent sm:px-3 sm:text-[0.9375rem]",
            inSettings && "font-semibold",
          )}
          ariaLabel={t("edition.nav.settings")}
          label={
            <>
              <span className="sm:hidden">{t("edition.nav.settingsShort")}</span>
              <span className="hidden sm:inline">{t("edition.nav.settings")}</span>
            </>
          }
        >
          <ul className="grid gap-0.5">
            {SETTINGS_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActiveLink(href, pathname) ? "page" : undefined}
                  className={cn(navItemClass, "aria-[current=page]:font-semibold")}
                >
                  {t(label)}
                </Link>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-1 w-full border-t border-line px-3 py-2 text-left text-sm text-ink-muted transition-colors duration-(--motion-fast) hover:bg-lime hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("accountPage.signOut")}
          </button>
        </NavDisclosure>
      </div>
    </nav>
  );
}
