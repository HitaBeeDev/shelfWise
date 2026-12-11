"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

/**
 * Also the shop layout's Suspense fallback, so it's in the first HTML of every page.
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
