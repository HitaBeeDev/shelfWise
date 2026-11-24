"use client";

import {
  giftCardCodeSchema,
  type GiftCardStatus,
  type GiftCardWallet as Wallet,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { type FormEvent, useId, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { paymentKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

export const GIFT_CARD_STATUS: Record<
  GiftCardStatus,
  { label: string; tone: "success" | "neutral" | "warning" | "danger" }
> = {
  ACTIVE: { label: "Active", tone: "success" },
  SCHEDULED: { label: "Not yet active", tone: "warning" },
  USED_UP: { label: "Used up", tone: "neutral" },
  EXPIRED: { label: "Expired", tone: "danger" },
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
      toast({ title: "Gift card added to your account" });
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Couldn't add the card."),
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("giftCards.removeFromWallet", { params: { id } }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = giftCardCodeSchema.safeParse(code);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Invalid code");
    setError(null);
    add.mutate(parsed.data);
  };

  if (query.isPending) return <Skeleton className="h-48 w-full" />;
  if (query.isError) {
    return (
      <ErrorState title="Couldn't load your gift cards" onRetry={() => void query.refetch()} />
    );
  }
  const wallet: Wallet = query.data;

  return (
    <div className="grid gap-6">
      <section className="grid gap-1 rounded-md border border-line bg-surface p-5">
        <p className="text-sm text-ink-muted">Store credit</p>
        <p className="font-serif text-4xl font-semibold tabular-nums">
          {formatCents(wallet.storeCreditCents)}
        </p>
        <p className="text-sm text-ink-muted">
          Tick “Use my store credit” at checkout. Credit pays the books and the shipping; it&apos;s
          a payment, so book prices stay fixed.
        </p>
      </section>

      <form onSubmit={submit} className="grid gap-1.5">
        <label htmlFor={codeId} className="text-sm font-medium">
          Add a gift card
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
            Add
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
                  <span className="font-mono">Gift card •••• {card.last4}</span>
                  <Badge variant={GIFT_CARD_STATUS[card.status].tone}>
                    {GIFT_CARD_STATUS[card.status].label}
                  </Badge>
                </p>
                <p className="text-sm text-ink-muted">
                  {formatCents(card.balanceCents)} of {formatCents(card.initialCents)} left · valid
                  until {card.expiresOn}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                loading={remove.isPending && remove.variables === card.id}
                onClick={() => remove.mutate(card.id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">
          No gift cards in your account yet.{" "}
          <Link
            href={routes.giftCards()}
            className="text-accent underline-offset-4 hover:underline"
          >
            Give one
          </Link>
          .
        </p>
      )}
    </div>
  );
}
