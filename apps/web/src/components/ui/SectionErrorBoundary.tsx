"use client";

import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { catchError, type ErrorInfo } from "next/error";
import type { ReactNode } from "react";

import { ErrorState } from "./ErrorState";

interface FallbackProps {
  title?: ReactNode;
  onReset: () => void;
  className?: string;
}

function Fallback({ title, onReset, className }: FallbackProps, { error, retry }: ErrorInfo) {
  return (
    <ErrorState
      error={error}
      title={title}
      className={className}
      onRetry={() => {
        onReset(); // let failed TanStack queries refetch instead of rethrowing the cached error
        retry(); // re-render (and re-fetch server data for) this section
      }}
    />
  );
}

const Boundary = catchError(Fallback);

/**
 * Wraps one major section (filters, results, reviews, an admin table) so a crash there
 * shows an error card with a working "Try again" while the rest of the page keeps working.
 * Built on Next's `catchError`, so `notFound()` and `redirect()` pass straight through.
 */
export function SectionErrorBoundary({
  children,
  title,
  className,
}: {
  children: ReactNode;
  title?: ReactNode;
  className?: string;
}) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <Boundary title={title} onReset={reset} className={className}>
          {children}
        </Boundary>
      )}
    </QueryErrorResetBoundary>
  );
}
