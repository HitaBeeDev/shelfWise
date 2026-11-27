"use client";

import type { ReactNode } from "react";

import { useLocalizeMessage, useT } from "@/i18n/client";
import type { TFunction } from "@/i18n/messages";
import { ApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import { Button } from "./Button";

interface ErrorStateProps {
  error?: unknown;
  title?: ReactNode;
  onRetry?: () => void;
  className?: string;
}

function describe(
  error: unknown,
  t: TFunction,
  localize: (message: string) => string,
): { message: string; reference?: string } {
  if (error instanceof ApiError) {
    return {
      message: error.isNetworkError
        ? localize(error.message)
        : error.statusCode >= 500
          ? t("error.serverProblem")
          : localize(error.message),
      reference: error.requestId,
    };
  }
  // Server Component errors arrive with a digest instead of a message (no leaked details).
  if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
    return { message: t("error.loading"), reference: error.digest };
  }
  return { message: t("error.loading") };
}

/** Every data view renders this when it fails. */
export function ErrorState({ error, title, onRetry, className }: ErrorStateProps) {
  const t = useT();
  const { message, reference } = describe(error, t, useLocalizeMessage());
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
