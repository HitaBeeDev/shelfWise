"use client";

import { GIFT_BUYER_NAME_MAX } from "@shelfwise/shared";
import { useId, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

import { useGiftClaims } from "./use-gift-claims";

/**
 * Header line for a shared list's gift marks (CHECKLIST 25.6). The owner is told the
 * marks are hidden from them; buyers how many are taken. Nothing until the marks are known.
 */
export function GiftClaimsNotice({ shareToken, total }: { shareToken: string; total: number }) {
  const gifts = useGiftClaims(shareToken);
  if (!gifts.ready) return null;
  if (gifts.hidden) {
    return (
      <p className="text-sm text-pretty text-ink-muted">
        This is your list. If friends mark books as bought, you won&apos;t see it here, so the
        surprise holds.
      </p>
    );
  }
  if (total === 0) return null;
  const taken = gifts.claims.length;
  return (
    <p className="text-sm text-pretty text-ink-muted">
      Buying a gift? Mark it as bought so nobody gets it twice. The owner never sees the marks.
      {taken > 0 && (
        <>
          {" "}
          <span className="font-medium text-ink">
            {taken} of {total} already bought.
          </span>
        </>
      )}
    </p>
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
  if (!gifts.ready || gifts.hidden) return null;

  const claim = gifts.claimOf(productId);
  if (claim) {
    const mine = gifts.isMine(productId);
    return (
      <div className="relative z-10 flex flex-wrap items-center gap-x-2 gap-y-1">
        <Badge variant="success">
          {mine
            ? "You bought this"
            : claim.buyerName
              ? `Bought by ${claim.buyerName}`
              : "Already bought"}
        </Badge>
        {mine && (
          <Button
            type="button"
            variant="link"
            size="sm"
            disabled={gifts.pending}
            onClick={() => gifts.release(productId)}
          >
            Undo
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
        I bought this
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
        Your name for the others (optional)
      </label>
      <Input
        id={nameId}
        value={name}
        maxLength={GIFT_BUYER_NAME_MAX}
        autoComplete="given-name"
        onChange={(event) => setName(event.target.value)}
        className="h-8"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={gifts.pending}>
          Mark as bought
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
