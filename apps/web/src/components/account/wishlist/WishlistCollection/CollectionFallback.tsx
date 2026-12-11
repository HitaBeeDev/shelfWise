"use client";

import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";

import { CollectionSkeleton } from "./CollectionSkeleton";

export function CollectionFallback({
  pending,
  error,
  onRetry,
}: {
  pending: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const t = useT();
  if (pending) return <CollectionSkeleton />;
  return (
    <div className="pt-6">
      <ErrorState error={error} title={t("wishView.error")} onRetry={onRetry} />
    </div>
  );
}
