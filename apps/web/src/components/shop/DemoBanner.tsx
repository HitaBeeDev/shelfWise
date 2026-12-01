"use client";

import { Link, useShopPathname, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

/**
 * "This is a demo shop" on every page (DECISIONS D6): a thin strip while browsing, the
 * full notice with the test card during checkout, where the card number matters. Always
 * shown, never dismissible, so nobody can mistake it for a real shop.
 */
export function DemoBanner() {
  const pathname = useShopPathname();
  return pathname.startsWith("/checkout") ? <DemoBannerBody /> : <DemoBannerSlim />;
}

/**
 * The everyday strip, one quiet line with a link to what is simulated. Also the Suspense
 * fallback in the shop layout, so it's in the first HTML of every page.
 */
export function DemoBannerSlim() {
  const t = useT();
  return (
    <aside aria-label={t("demo.notice")} className="bg-ink text-paper print:hidden">
      <p className="mx-auto flex w-full max-w-shell flex-wrap items-center justify-center gap-x-1 px-6 py-1.5 text-xs md:justify-start md:px-12 lg:h-7 lg:flex-nowrap lg:py-0 xl:px-16">
        <span className="mr-2 bg-lime px-1.5 py-px font-bold text-ink uppercase">
          {t("demo.tag")}
        </span>
        {t("demo.portfolio")}
        <span aria-hidden> · </span>
        <span className="sr-only">. </span>
        {t("demo.testPayments")}
        <span aria-hidden> · </span>
        <span className="sr-only">. </span>
        {t("demo.noOrders")}{" "}
        <Link
          href={routes.demo()}
          className="underline decoration-paper/40 underline-offset-2 hover:decoration-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
        >
          {t("demo.whatsSimulated")}
        </Link>
      </p>
    </aside>
  );
}

/** The full notice with the test card, shown during checkout. */
export function DemoBannerBody() {
  const t = useT();
  return (
    <aside aria-label={t("demo.notice")} className="bg-ink text-paper print:hidden">
      <div className="mx-auto w-full max-w-7xl px-4 py-2 text-xs sm:px-6 sm:text-sm">
        <p className="text-pretty">
          <strong className="font-semibold">{t("demo.checkoutLead")}</strong>{" "}
          {t("demo.checkoutBody")}{" "}
          <span className="font-mono whitespace-nowrap select-all">4242 4242 4242 4242</span>.
        </p>
      </div>
    </aside>
  );
}
