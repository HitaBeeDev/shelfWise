"use client";

import { GIFT_BUYER_NAME_MAX } from "@shelfwise/shared";
import { useId } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

interface ClaimFormProps {
  name: string;
  onName: (name: string) => void;
  pending: boolean;
  onSubmit: () => void;
  onCancel: () => void;
}

export function ClaimForm({ name, onName, pending, onSubmit, onCancel }: ClaimFormProps) {
  const nameId = useId();
  const t = useT();
  return (
    <form
      className="relative z-10 grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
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
        onChange={(event) => onName(event.target.value)}
        className="h-8"
      />
      <p id={`${nameId}-hint`} className="text-xs text-ink-muted">
        {t("gift.nameHint")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {t("gift.mark")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
