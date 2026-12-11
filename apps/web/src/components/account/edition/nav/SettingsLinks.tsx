"use client";

import { isActiveLink } from "@/components/account/AccountNav/is-active-link";
import { useAuth } from "@/components/providers/auth/use-auth";
import { navItemClass } from "@/components/shop/nav/nav-styles";
import { Link } from "@/i18n/client/Link";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { SETTINGS_LINKS } from "./edition-nav-links";

export function SettingsLinks() {
  const t = useT();
  const pathname = useShopPathname();
  const { signOut } = useAuth();
  return (
    <>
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
    </>
  );
}
