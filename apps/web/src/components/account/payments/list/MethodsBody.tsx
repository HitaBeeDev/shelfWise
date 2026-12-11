"use client";

import type { SavedPaymentMethod } from "@shelfwise/shared";
import type { RefObject } from "react";

import type { Shown } from "@/components/account/settings/presence/shown.types";
import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";

import { MethodRow } from "./MethodRow";
import { MethodsSkeleton } from "./MethodsSkeleton";
import { NoSavedMethods } from "./NoSavedMethods";

interface MethodsBodyProps {
  pending: boolean;
  failed: boolean;
  onRetry: () => void;
  shown: Shown<SavedPaymentMethod>[];
  listRef: RefObject<HTMLUListElement | null>;
  onRemove: (method: SavedPaymentMethod) => void;
}

export function MethodsBody({
  pending,
  failed,
  onRetry,
  shown,
  listRef,
  onRemove,
}: MethodsBodyProps) {
  const t = useT();
  if (pending) return <MethodsSkeleton />;
  if (failed) {
    return (
      <div className="py-6">
        <ErrorState title={t("methods.error")} onRetry={onRetry} />
      </div>
    );
  }
  if (shown.length === 0) return <NoSavedMethods />;

  return (
    <ul ref={listRef} className="relative">
      {shown.map(({ item, leaving }) => (
        <MethodRow key={item.id} method={item} leaving={leaving} onRemove={onRemove} />
      ))}
    </ul>
  );
}
