"use client";

import { useId, useState } from "react";

import { Underlined } from "@/components/auth/auth-fields/Underlined";
import { authFieldClass } from "@/components/auth/auth-styles";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

import { BalanceResult } from "./gift-balance/BalanceResult";
import { useBalanceCheck } from "./gift-balance/use-balance-check";

export function GiftCardBalance() {
  const id = useId();
  const [code, setCode] = useState("");
  const { busy, balance, error, check } = useBalanceCheck();
  const t = useT();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void check(code);
      }}
      className="grid max-w-xl gap-2"
    >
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
        {balance && <BalanceResult balance={balance} />}
      </div>
    </form>
  );
}
