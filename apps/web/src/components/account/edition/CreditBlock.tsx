"use client";

import { useWallet } from "@/components/account/use-wallet";
import { ArrowLink } from "@/components/shop/home/SectionHead/ArrowLink";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { CreditBalance } from "./CreditBalance";
import { CreditError } from "./CreditError";
import { SectionLabel } from "./SectionLabel";

/**
 * Uses the wallet's own query so the Gift cards page opens instantly. A zero is only shown
 * when the balance really is zero, never for a failed load.
 */
export function CreditBlock({ n }: { n: number }) {
  const t = useT();
  const wallet = useWallet();

  return (
    <section
      aria-labelledby="ed-credit-title"
      className="grid content-between gap-4 bg-lime p-5 text-[#171714] sm:p-6"
    >
      <SectionLabel n={n}>
        <span id="ed-credit-title">{t("edition.credit.label")}</span>
      </SectionLabel>

      <div className="grid gap-1.5">
        {wallet.isPending ? (
          <span aria-hidden className="h-10 w-36 bg-[#171714]/10" />
        ) : wallet.isError ? (
          <CreditError onRetry={() => void wallet.refetch()} />
        ) : (
          <CreditBalance wallet={wallet.data} />
        )}
      </div>

      <ArrowLink href={routes.accountGiftCards()}>{t("edition.credit.manage")}</ArrowLink>
    </section>
  );
}
