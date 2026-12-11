"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { orderListHref } from "@/lib/order-filters/order-list-href";

export function NoMatch() {
  const t = useT();
  return (
    <div data-wl-in="" className="grid justify-items-start gap-3 border-t border-ink py-8">
      <p className="font-editorial text-2xl italic">{t("archive.noMatch")}</p>
      <Link
        href={orderListHref({})}
        scroll={false}
        className="inline-flex h-10 items-center border border-ink px-4 text-xs font-semibold tracking-[0.06em] uppercase transition-colors duration-(--motion-fast) hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {t("orderList.clear")}
      </Link>
    </div>
  );
}
