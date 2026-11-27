"use client";

import {
  giftCardCodeSchema,
  type GiftCardStatus,
  type GiftCardWallet as Wallet,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useId, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { Link, useLocalizeMessage, useRich, useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/messages";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { paymentKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

export const GIFT_CARD_STATUS: Record<
  GiftCardStatus,
  { label: MessageKey; tone: "success" | "neutral" | "warning" | "danger" }
> = {
  ACTIVE: { label: "giftStatus.ACTIVE", tone: "success" },
  SCHEDULED: { label: "giftStatus.SCHEDULED", tone: "warning" },
  USED_UP: { label: "giftStatus.USED_UP", tone: "neutral" },
  EXPIRED: { label: "giftStatus.EXPIRED", tone: "danger" },
};

/**
 * ★ Account → Gift cards (CHECKLIST 25.8): the reader's store credit. Add a card by its
 * code and its balance becomes credit to tick at checkout ("Use my store credit"); what an
 * order doesn't use stays on the card. Removing a card from the account keeps its balance.
 */
export function GiftCardWallet() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const toast = useToast();
  const codeId = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const rich = useRich();
  const localize = useLocalizeMessage();
  const key = paymentKeys.wallet(user?.id ?? "");
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("giftCards.wallet", { signal }),
    enabled: Boolean(user),
  });
  const add = useMutation({
    mutationFn: (value: string) => endpoint("giftCards.addToWallet", { body: { code: value } }),
    onSuccess: (wallet) => {
      queryClient.setQueryData(key, wallet);
      setCode("");
      toast({ title: t("wallet.added") });
    },
    onError: (e) => setError(e instanceof ApiError ? localize(e.message) : t("wallet.addFailed")),
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("giftCards.removeFromWallet", { params: { id } }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = giftCardCodeSchema.safeParse(code);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message;
      return setError(message ? localize(message) : t("wallet.invalid"));
    }
    setError(null);
    add.mutate(parsed.data);
  };

  if (query.isPending) return <Skeleton className="h-48 w-full" />;
  if (query.isError) {
    return <ErrorState title={t("wallet.error")} onRetry={() => void query.refetch()} />;
  }
  const wallet: Wallet = query.data;

  return (
    <div className="grid gap-6">
      <section className="grid gap-1 rounded-md border border-line bg-surface p-5">
        <p className="text-sm text-ink-muted">{t("wallet.credit")}</p>
        <p className="font-serif text-4xl font-semibold tabular-nums">
          {formatCents(wallet.storeCreditCents)}
        </p>
        <p className="text-sm text-ink-muted">{t("wallet.creditHint")}</p>
      </section>

      <form onSubmit={submit} className="grid gap-1.5">
        <label htmlFor={codeId} className="text-sm font-medium">
          {t("wallet.add")}
        </label>
        <div className="flex max-w-lg gap-2">
          <Input
            id={codeId}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="SWGC-XXXX-XXXX-XXXX"
            autoComplete="off"
            aria-invalid={Boolean(error)}
            className="font-mono uppercase"
          />
          <Button type="submit" variant="secondary" loading={add.isPending} disabled={!code.trim()}>
            {t("wallet.addButton")}
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        )}
      </form>

      {wallet.cards.length > 0 ? (
        <ul className="grid gap-3">
          {wallet.cards.map((card) => (
            <li
              key={card.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-surface p-4"
            >
              <div className="grid gap-0.5">
                <p className="flex items-center gap-2 font-medium">
                  <span className="font-mono">{t("wallet.card", { last4: card.last4 })}</span>
                  <Badge variant={GIFT_CARD_STATUS[card.status].tone}>
                    {t(GIFT_CARD_STATUS[card.status].label)}
                  </Badge>
                </p>
                <p className="text-sm text-ink-muted">
                  {t("wallet.left", {
                    balance: formatCents(card.balanceCents),
                    initial: formatCents(card.initialCents),
                    date: card.expiresOn,
                  })}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                loading={remove.isPending && remove.variables === card.id}
                onClick={() => remove.mutate(card.id)}
              >
                {t("common.remove")}
              </Button>
            </li>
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
