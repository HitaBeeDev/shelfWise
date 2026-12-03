"use client";

import { type GiftCardBalance as Balance, giftCardCodeSchema } from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { GIFT_CARD_STATUS } from "@/components/account/GiftCardWallet";
import { Underlined } from "@/components/auth/auth-fields";
import { authFieldClass } from "@/components/auth/auth-styles";
import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { useLocalizeMessage, useRich, useT } from "@/i18n/client";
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
  const t = useT();
  const rich = useRich();
  const localize = useLocalizeMessage();

  const check = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = giftCardCodeSchema.safeParse(code);
    setBalance(null);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message;
      return setError(message ? localize(message) : t("giftBalance.invalid"));
    }
    setBusy(true);
    setError(null);
    setBalance(null);
    try {
      setBalance(await endpoint("giftCards.balance", { body: { code: parsed.data } }));
    } catch (e) {
      setError(e instanceof ApiError ? localize(e.message) : t("giftBalance.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void check(e)} className="grid max-w-xl gap-2">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {t("giftBalance.code")}
      </label>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <Underlined>
            <Input
              id={id}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="SWGC-XXXX-XXXX-XXXX"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(error)}
              className={`${authFieldClass} font-mono uppercase`}
            />
          </Underlined>
        </div>
        {/* Neutral and outlined: the page's one lime button is the purchase. */}
        <button
          type="submit"
          disabled={busy || !code.trim()}
          aria-busy={busy || undefined}
          className="flex h-12 shrink-0 items-center gap-2 border border-ink px-5 text-[0.8125rem] font-medium tracking-[0.06em] text-ink uppercase transition-[background-color,color,opacity] duration-[180ms] ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none"
        >
          {busy && (
            <span
              aria-hidden
              className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
            />
          )}
          {t("giftBalance.check")}
        </button>
      </div>
      <div aria-live="polite">
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
        {balance && (
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink">
            <span className="font-mono">•••• {balance.last4}</span>
            <Badge variant={GIFT_CARD_STATUS[balance.status].tone}>
              {t(GIFT_CARD_STATUS[balance.status].label)}
            </Badge>
            <span>
              {rich(
                "giftBalance.left",
                { b: <strong className="tabular-nums" /> },
                {
                  balance: formatCents(balance.balanceCents),
                  initial: formatCents(balance.initialCents),
                  date: balance.expiresOn,
                },
              )}
            </span>
          </p>
        )}
      </div>
    </form>
  );
}
