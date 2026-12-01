"use client";

import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

import { LanguageSwitch } from "./LanguageSwitch";

const linkClass =
  "rounded-xs text-ink-muted underline-offset-4 transition-colors duration-(--motion-hover) hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring";

const headingClass = "text-sm font-medium text-ink";

/**
 * The footer on deep forest green (a dark island: every token flips inside it), with the
 * shop's identity set large, then shop, help and legal links, and the language and theme.
 */
export function SiteFooter() {
  const t = useT();
  return (
    <footer data-theme="dark" className="mt-auto bg-paper text-ink">
      <div className="mx-auto grid w-full max-w-shell gap-14 px-5 pt-20 pb-12 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12">
        <div className="grid content-start gap-4 lg:col-span-5">
          <p className="font-serif text-[2.5rem] leading-none tracking-[-0.02em]">Shelfwise</p>
          <p className="max-w-sm text-pretty text-ink-muted">{t("footer.tagline")}</p>
        </div>
        <nav aria-label={t("footer.shop")} className="grid content-start gap-3 lg:col-span-2">
          <p className={headingClass}>{t("footer.shop")}</p>
          <Link href={routes.books()} className={linkClass}>
            {t("footer.browse")}
          </Link>
          <Link href={routes.giftCards()} className={linkClass}>
            {t("footer.giftCards")}
          </Link>
          <Link href={routes.accountSpecialOrders()} className={linkClass}>
            {t("footer.specialOrder")}
          </Link>
        </nav>
        <nav aria-label={t("footer.help")} className="grid content-start gap-3 lg:col-span-2">
          <p className={headingClass}>{t("footer.help")}</p>
          <Link href={routes.support()} className={linkClass}>
            {t("footer.contact")}
          </Link>
          <Link href={routes.prices()} className={linkClass}>
            {t("footer.prices")}
          </Link>
        </nav>
        <nav aria-label={t("footer.legal")} className="grid content-start gap-3 lg:col-span-3">
          <p className={headingClass}>{t("footer.legal")}</p>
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
      <div className="mx-auto flex w-full max-w-shell flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-6 text-sm text-ink-muted sm:px-8 lg:px-12">
        <p>
          {t("footer.dataFrom")}{" "}
          <a href="https://openlibrary.org" className={linkClass} rel="noopener">
            Open Library
          </a>
          .
        </p>
        <div className="flex items-center gap-3">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
