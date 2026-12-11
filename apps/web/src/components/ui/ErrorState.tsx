"use client";

import type { ReactNode } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Button } from "./Button";
import { describeError } from "./describe-error";

interface ErrorStateProps {
  error?: unknown;
  title?: ReactNode;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ error, title, onRetry, className }: ErrorStateProps) {
  const t = useT();
  const { message, reference } = describeError(error, t, useLocalizeMessage());
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-md border border-danger/30 bg-danger-soft/50 px-6 py-10 text-center",
        className,
      )}
    >
      <h3 className="font-serif text-xl text-ink">{title ?? t("error.couldntLoad")}</h3>
      <p className="max-w-sm text-sm text-ink-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-1">
          {t("common.tryAgain")}
        </Button>
      )}
      {reference && (
        <p className="font-mono text-xs text-ink-muted">
          {t("error.reference")} <span className="select-all">{reference}</span>
        </p>
      )}
    </div>
  );
}
