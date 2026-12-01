"use client";

import { GIFT_BUYER_NAME_MAX } from "@shelfwise/shared";
import { useId, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client";

import { useGiftClaims } from "./use-gift-claims";

/**
 * Header line for a shared list's gift marks (CHECKLIST 25.6). The owner is told the
 * marks are hidden from them; buyers how many are taken. Nothing until the marks are known.
 */
export function GiftClaimsNotice({ shareToken, total }: { shareToken: string; total: number }) {
  const gifts = useGiftClaims(shareToken);
  const t = useT();
  if (!gifts.ready) return null;
  if (gifts.hidden) {
    return <p className="text-sm text-pretty text-ink-muted">{t("gift.ownList")}</p>;
  }
  if (total === 0) return null;
  const taken = gifts.claims.length;
  return (
    <div className="grid gap-1.5 text-sm text-pretty">
      <p className="text-ink-muted">
        {t("gift.buying")}
        {taken > 0 && (
          <>
            {" "}
            <span className="font-medium text-ink">{t("gift.taken", { taken, total })}</span>
          </>
        )}
      </p>
      {/* ★ The promise that makes marking safe, on its own line (CHECKLIST §4.10). */}
      <p className="flex items-start gap-2 font-medium text-ink">
        <EyeOffIcon />
        {t("gift.secret")}
      </p>
    </div>
  );
}

/**
 * Per book on a shared list: "Already bought" (with the buyer's name if they gave one, and
 * Undo for the browser that marked it), or "I bought this" with an optional name. Sits
 * above the card's link overlay. Nothing for the owner.
 */
export function GiftClaimControl({
  shareToken,
  productId,
}: {
  shareToken: string;
  productId: string;
}) {
  const gifts = useGiftClaims(shareToken);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const nameId = useId();
  const t = useT();
  if (!gifts.ready || gifts.hidden) return null;

  const claim = gifts.claimOf(productId);
  if (claim) {
    const mine = gifts.isMine(productId);
    return (
      <div className="relative z-10 flex flex-wrap items-center gap-x-2 gap-y-1">
        <Badge variant="success">
          {mine
            ? t("gift.youBought")
            : claim.buyerName
              ? t("gift.boughtBy", { name: claim.buyerName })
              : t("gift.alreadyBought")}
        </Badge>
        {mine && (
          <Button
            type="button"
            variant="link"
            size="sm"
            disabled={gifts.pending}
            onClick={() => gifts.release(productId)}
          >
            {t("common.undo")}
          </Button>
        )}
      </div>
    );
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="relative z-10 justify-self-start"
        onClick={() => setOpen(true)}
      >
        {t("gift.iBought")}
      </Button>
    );
  }

  return (
    <form
      className="relative z-10 grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        gifts.claim(
          { productId, buyerName: name.trim() || undefined },
          { onSuccess: () => setOpen(false) },
        );
      }}
    >
      <label htmlFor={nameId} className="text-xs text-ink-muted">
        {t("gift.yourName")}
      </label>
      <Input
        id={nameId}
        aria-describedby={`${nameId}-hint`}
        value={name}
        maxLength={GIFT_BUYER_NAME_MAX}
        autoComplete="given-name"
        onChange={(event) => setName(event.target.value)}
        className="h-8"
      />
      <p id={`${nameId}-hint`} className="text-xs text-ink-muted">
        {t("gift.nameHint")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={gifts.pending}>
          {t("gift.mark")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}

function EyeOffIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-accent">
      <path
        d="M2 8s2.2-4 6-4 6 4 6 4-2.2 4-6 4-6-4-6-4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <circle cx="8" cy="8" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="m2.5 2.5 11 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
