"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";

import { useGiftClaims } from "../use-gift-claims/use-gift-claims";
import { ClaimedBadge } from "./ClaimedBadge";
import { ClaimForm } from "./ClaimForm";

/**
 * Only the browser that made a mark can undo it. Nothing for the owner.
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
  const t = useT();
  if (!gifts.ready || gifts.hidden) return null;

  const claim = gifts.claimOf(productId);
  if (claim) {
    return (
      <ClaimedBadge
        claim={claim}
        mine={gifts.isMine(productId)}
        pending={gifts.pending}
        onUndo={() => gifts.release(productId)}
      />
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
    <ClaimForm
      name={name}
      onName={setName}
      pending={gifts.pending}
      onSubmit={() =>
        gifts.claim(
          { productId, buyerName: name.trim() || undefined },
          { onSuccess: () => setOpen(false) },
        )
      }
      onCancel={() => setOpen(false)}
    />
  );
}
