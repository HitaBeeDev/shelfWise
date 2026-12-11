"use client";

import type { ReactNode } from "react";

import { useT } from "@/i18n/client/use-t";

import { textAction } from "../checkout-styles";

export function ReviewRow({
  term,
  children,
  onEdit,
}: {
  term: string;
  children: ReactNode;
  onEdit?: () => void;
}) {
  const t = useT();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 border-b border-line py-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
      <dt className="text-ink-muted">{term}</dt>
      <dd className="col-span-2 row-start-2 text-ink sm:col-span-1 sm:row-start-auto">
        {children}
      </dd>
      {onEdit && (
        <dd className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto">
          <button type="button" onClick={onEdit} className={textAction}>
            {t("step.edit")}
            <span className="sr-only"> {term}</span>
          </button>
        </dd>
      )}
    </div>
  );
}
