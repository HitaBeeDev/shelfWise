"use client";

import { ApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import { Button } from "./Button";

interface ErrorStateProps {
  error?: unknown;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

function describe(error: unknown): { message: string; reference?: string } {
  if (error instanceof ApiError) {
    return {
      message: error.isNetworkError
        ? error.message
        : error.statusCode >= 500
          ? "The server had a problem. Please try again in a moment."
          : error.message,
      reference: error.requestId,
    };
  }
  // Server Component errors arrive with a digest instead of a message (no leaked details).
  if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
    return { message: "Something went wrong while loading this.", reference: error.digest };
  }
  return { message: "Something went wrong while loading this." };
}

/** Every data view renders this when it fails. */
export function ErrorState({
  error,
  title = "Couldn't load this",
  onRetry,
  className,
}: ErrorStateProps) {
  const { message, reference } = describe(error);
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-md border border-danger/30 bg-danger-soft/50 px-6 py-10 text-center",
        className,
      )}
    >
      <h3 className="font-serif text-xl text-ink">{title}</h3>
      <p className="max-w-sm text-sm text-ink-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-1">
          Try again
        </Button>
      )}
      {reference && (
        <p className="font-mono text-xs text-ink-muted">
          Reference: <span className="select-all">{reference}</span>
        </p>
      )}
    </div>
  );
}
