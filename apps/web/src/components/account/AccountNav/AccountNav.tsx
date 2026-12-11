"use client";

import { Fragment, useEffect, useRef } from "react";

import { useAuth } from "@/components/providers/auth/use-auth";
import { Link } from "@/i18n/client/Link";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { ACCOUNT_GROUPS } from "./AccountNav.constants";
import { isActiveLink } from "./is-active-link";

/**
 * Below `lg`, one sideways-scrolling row of tabs so the page starts right under it; group
 * names stay for screen readers.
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
          "relative -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)]",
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
