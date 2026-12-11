"use client";

import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { catchError } from "next/error";
import type { ReactNode } from "react";

import { SectionErrorFallback } from "./SectionErrorFallback";

const Boundary = catchError(SectionErrorFallback);

/**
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
