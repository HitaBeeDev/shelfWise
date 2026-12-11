"use client";

import { Link } from "@/i18n/client/Link";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { PersonIcon } from "./PersonIcon";

export function SignInLink() {
  const t = useT();
  const pathname = useShopPathname();
  return (
    <Link
      // Back to this page after signing in; from the sign-in pages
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
