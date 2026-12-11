"use client";

import type { GiftOptions } from "@shelfwise/shared";
import { useState } from "react";

import { giftFromMessage } from "@/components/shop/gift/GiftMessageField/gift-from-message";
import { GiftMessageField } from "@/components/shop/gift/GiftMessageField/GiftMessageField";
import { GiftIcon } from "@/components/shop/gift/GiftNote/GiftIcon";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";

interface GiftEditFormProps {
  gift: GiftOptions | null;
  onSave: (gift: GiftOptions) => void;
  onCancel: () => void;
}

export function GiftEditForm({ gift, onSave, onCancel }: GiftEditFormProps) {
  const [message, setMessage] = useState(gift?.message ?? "");
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  return (
    <form
      className="grid gap-2 rounded-sm border border-line bg-surface-sunken p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const result = giftFromMessage(message);
        if (!result.ok) return setError(result.error);
        onSave(result.gift);
      }}
    >
      <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
        <GiftIcon className="text-accent" />
        {t("lineGift.free")}
      </p>
      <GiftMessageField
        value={message}
        onChange={(value) => {
          setMessage(value);
          setError(null);
        }}
        error={error}
        autoFocus
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          {gift ? t("common.save") : t("lineGift.wrap")}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
