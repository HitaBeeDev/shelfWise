"use client";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { AddGiftCardForm } from "./gift-card-wallet/AddGiftCardForm";
import { useWalletCards } from "./gift-card-wallet/use-wallet-cards";
import { WalletCard } from "./gift-card-wallet/WalletCard";

export function GiftCardWallet() {
  const t = useT();
  const rich = useRich();
  const { query, add, remove } = useWalletCards();

  if (query.isPending) return <Skeleton className="h-48 w-full" />;
  if (query.isError)
    return <ErrorState title={t("wallet.error")} onRetry={() => void query.refetch()} />;
  const wallet = query.data;

  return (
    <div className="grid gap-6">
      <section className="grid gap-1 rounded-md border border-line bg-surface p-5">
        <p className="text-sm text-ink-muted">{t("wallet.credit")}</p>
        <p className="font-serif text-4xl font-semibold tabular-nums">
          {formatCents(wallet.storeCreditCents)}
        </p>
        <p className="text-sm text-ink-muted">{t("wallet.creditHint")}</p>
      </section>
      <AddGiftCardForm add={add} />
      {wallet.cards.length > 0 ? (
        <ul className="grid gap-3">
          {wallet.cards.map((card) => (
            <WalletCard
              key={card.id}
              card={card}
              removing={remove.isPending && remove.variables === card.id}
              onRemove={() => remove.mutate(card.id)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">
          {rich("wallet.none", {
            link: (
              <Link
                href={routes.giftCards()}
                className="text-accent underline-offset-4 hover:underline"
              />
            ),
          })}
        </p>
      )}
    </div>
  );
}
