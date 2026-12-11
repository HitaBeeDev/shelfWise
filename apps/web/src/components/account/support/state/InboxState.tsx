"use client";

import type { ReactNode } from "react";

import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";

import { InboxSkeleton } from "./InboxSkeleton";
import { NoSupportRequests } from "./NoSupportRequests";

interface InboxStateProps {
  pending: boolean;
  failed: boolean;
  empty: boolean;
  onRetry: () => void;
  children: ReactNode;
}

export function InboxState({ pending, failed, empty, onRetry, children }: InboxStateProps) {
  const t = useT();
  if (pending) return <InboxSkeleton />;
  if (failed) {
    return (
      <div className="py-6">
        <ErrorState title={t("supportHistory.error")} onRetry={onRetry} />
      </div>
    );
  }
  if (empty) return <NoSupportRequests />;
  return children;
}
