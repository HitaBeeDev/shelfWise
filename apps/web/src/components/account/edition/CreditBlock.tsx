"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { paymentKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

import { RollingValue } from "./EditionMotion";
import { EditionLink, SectionLabel } from "./EditionParts";

/**
 * ★ 03 — Your credit: a small acid-lime block, ink type (13.5:1) in both themes. The
 * balance is the gift card wallet's own query (the Gift cards page opens with it at
 * once), set large in a regular weight. While it loads the space holds a bar, and if it
 * fails it says so: a zero is only ever shown when the balance really is zero.
 */
export function CreditBlock() {
  const { user } = useUser();
  const t = useT();
  const wallet = useQuery({
    queryKey: paymentKeys.wallet(user?.id ?? ""),
    queryFn: ({ signal }) => endpoint("giftCards.wallet", { signal }),
    enabled: Boolean(user),
  });
  const active =
    wallet.data?.cards.filter((c) => c.status === "ACTIVE" && c.balanceCents > 0).length ?? 0;

  return (
    <section
      aria-labelledby="ed-credit-title"
      className="grid content-between gap-6 bg-lime p-6 text-[#171714] sm:p-8"
    >
      <SectionLabel n={3}>
        <span id="ed-credit-title">{t("edition.credit.label")}</span>
      </SectionLabel>

      <div className="grid gap-2">
        {wallet.isPending ? (
          <span aria-hidden className="h-[3.25rem] w-40 bg-[#171714]/10" />
        ) : wallet.isError ? (
          <div className="grid gap-2">
            <p className="font-editorial text-2xl leading-tight italic">
              {t("edition.credit.error")}
            </p>
            <button
              type="button"
              onClick={() => void wallet.refetch()}
              className="justify-self-start border-b-2 border-current pb-0.5 text-xs font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
            >
              {t("edition.retry")}
            </button>
          </div>
        ) : (
          <>
            <p className="text-[clamp(2.75rem,2.2rem+1.6vw,3.75rem)] leading-none font-normal tracking-[-0.035em] tabular-nums">
              <RollingValue value={formatCents(wallet.data.storeCreditCents)} />
            </p>
            <p className="text-sm">
              {wallet.data.storeCreditCents > 0
                ? t(active === 1 ? "overview.creditCards.one" : "overview.creditCards.other", {
                    count: active,
                  })
                : t("edition.credit.none")}
            </p>
          </>
        )}
      </div>

      <EditionLink href={routes.accountGiftCards()}>{t("edition.credit.manage")}</EditionLink>
    </section>
  );
}
