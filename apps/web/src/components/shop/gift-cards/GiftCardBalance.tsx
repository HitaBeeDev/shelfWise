"use client";

import { type GiftCardBalance as Balance, giftCardCodeSchema } from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { GIFT_CARD_STATUS } from "@/components/account/GiftCardWallet";
import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

/**
 * ★ Check a gift card's balance by its code (CHECKLIST 25.8). Public, and rate-limited on
 * the server like a login: a code is a bearer secret, so guessing must stay slow.
 */
export function GiftCardBalance() {
  const id = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [error, setError] = useState<string | null>(null);

  const check = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = giftCardCodeSchema.safeParse(code);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Invalid code");
    setBusy(true);
    setError(null);
    setBalance(null);
    try {
      setBalance(await endpoint("giftCards.balance", { body: { code: parsed.data } }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't check the balance.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void check(e)} className="grid gap-3">
      <label htmlFor={id} className="text-sm font-medium">
        Gift card code
      </label>
      <div className="flex max-w-lg gap-2">
        <Input
          id={id}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="SWGC-XXXX-XXXX-XXXX"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          className="font-mono uppercase"
        />
        <Button type="submit" variant="secondary" loading={busy} disabled={!code.trim()}>
          Check balance
        </Button>
      </div>
      <div aria-live="polite">
        {error && <p className="text-sm text-danger">{error}</p>}
        {balance && (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-mono">•••• {balance.last4}</span>
            <Badge variant={GIFT_CARD_STATUS[balance.status].tone}>
              {GIFT_CARD_STATUS[balance.status].label}
            </Badge>
            <span>
              <strong className="tabular-nums">{formatCents(balance.balanceCents)}</strong> of{" "}
              {formatCents(balance.initialCents)} left, valid until {balance.expiresOn}
            </span>
          </p>
        )}
      </div>
    </form>
  );
}
