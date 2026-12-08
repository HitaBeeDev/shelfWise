"use client";

import { useId, useState } from "react";

import { TestCredentialList, useTestCredentials } from "@/components/shop/payments/TestCredentials";
import { Link, useShopPathname, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * "This is a demo shop" on every page (DECISIONS D6): a thin strip while browsing, the
 * checkout's compact notice with the test payment details during checkout. Always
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

/**
 * ★ The checkout's notice, one compact line: "DEMO — Test payments only. No real
 * charges or deliveries." and "Test payment details", which folds open a panel under the
 * strip with the test cards, IBAN, name, expiry and CVC (copyable), and what's simulated.
 * Opens to its height (250ms) as its contents fade in (180ms); folded, it's inert.
 */
export function DemoBannerBody() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rows = useTestCredentials();
  return (
    <aside aria-label={t("demo.notice")} className="print:hidden">
      <div className="bg-ink text-paper">
        <p className="mx-auto flex w-full max-w-shell flex-wrap items-center gap-x-2 gap-y-1 px-6 py-1.5 text-xs md:px-12 xl:px-16">
          <span className="bg-lime px-1.5 py-px font-bold text-ink uppercase">{t("demo.tag")}</span>
          <span>{t("demo.checkoutLine")}</span>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen(!open)}
            className="ml-auto inline-flex items-center gap-1 underline decoration-paper/40 underline-offset-2 hover:decoration-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
          >
            {t("demo.testDetails")}
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className={cn(
                "size-3 transition-transform duration-180 ease-page motion-reduce:transition-none",
                open && "rotate-180",
              )}
            >
              <path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </p>
      </div>
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid border-line transition-[grid-template-rows] ease-page motion-reduce:transition-none",
          open ? "grid-rows-[1fr] border-b duration-250" : "grid-rows-[0fr] duration-200",
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-opacity ease-page motion-reduce:transition-none",
            open ? "opacity-100 delay-50 duration-180" : "opacity-0 duration-100",
          )}
        >
          <div className="mx-auto grid w-full max-w-shell gap-2 px-6 py-4 md:px-12 xl:px-16">
            <TestCredentialList rows={rows} className="max-w-xl" />
            <p className="text-xs text-ink-muted">
              {t("demo.checkoutMore")}{" "}
              <Link
                href={routes.demo()}
                className="underline decoration-ink/30 underline-offset-2 hover:decoration-ink"
              >
                {t("demo.whatsSimulated")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
