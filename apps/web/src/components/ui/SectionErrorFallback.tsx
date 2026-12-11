"use client";

import type { ErrorInfo } from "next/error";
import type { ReactNode } from "react";

import { ErrorState } from "./ErrorState";

interface SectionErrorFallbackProps {
  title?: ReactNode;
  onReset: () => void;
  className?: string;
}

export function SectionErrorFallback(
  { title, onReset, className }: SectionErrorFallbackProps,
  { error, retry }: ErrorInfo,
) {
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
