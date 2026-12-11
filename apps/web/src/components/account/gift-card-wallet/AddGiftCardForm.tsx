"use client";

import { giftCardCodeSchema } from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { ApiError } from "@/lib/api-error";

import type { useWalletCards } from "./use-wallet-cards";

export function AddGiftCardForm({ add }: { add: ReturnType<typeof useWalletCards>["add"] }) {
  const codeId = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const toast = useToast();
  const localize = useLocalizeMessage();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = giftCardCodeSchema.safeParse(code);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message;
      return setError(message ? localize(message) : t("wallet.invalid"));
    }
    setError(null);
    add.mutate(parsed.data, {
      onSuccess: () => {
        setCode("");
        toast({ title: t("wallet.added") });
      },
      onError: (e) => setError(e instanceof ApiError ? localize(e.message) : t("wallet.addFailed")),
    });
  };

  return (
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
  );
}
