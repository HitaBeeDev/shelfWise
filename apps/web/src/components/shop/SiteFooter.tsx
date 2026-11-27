"use client";

import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

const linkClass =
  "rounded-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring";

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="mt-auto border-t border-line bg-surface-sunken/40">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
        <div className="grid content-start gap-2">
          <p className="font-serif text-xl text-ink">Shelfwise</p>
          <p className="max-w-sm text-ink-muted">{t("footer.tagline")}</p>
        </div>
        <nav aria-label={t("footer.shop")} className="grid content-start gap-2">
          <Link href={routes.books()} className={linkClass}>
            {t("footer.browse")}
          </Link>
          <Link href={routes.prices()} className={linkClass}>
            {t("footer.prices")}
          </Link>
          <Link href={routes.giftCards()} className={linkClass}>
            {t("footer.giftCards")}
          </Link>
          <Link href={routes.support()} className={linkClass}>
            {t("footer.contact")}
          </Link>
          <Link href={routes.accountSpecialOrders()} className={linkClass}>
            {t("footer.specialOrder")}
          </Link>
        </nav>
        <nav aria-label={t("footer.legal")} className="grid content-start gap-2">
          <Link href={routes.impressum()} className={linkClass}>
            {t("footer.impressum")}
          </Link>
          <Link href={routes.privacy()} className={linkClass}>
            {t("footer.privacy")}
          </Link>
          <Link href={routes.withdrawal()} className={linkClass}>
            {t("footer.withdrawal")}
          </Link>
        </nav>
      </div>
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-line px-4 py-4 text-xs text-ink-muted sm:px-6">
        <p>
          {t("footer.dataFrom")}{" "}
          <a href="https://openlibrary.org" className={linkClass} rel="noopener">
            Open Library
          </a>
          .
        </p>
        <ThemeToggle />
      </div>
    </footer>
  );
}
