"use client";

import type { ReactNode } from "react";

import { useT } from "@/i18n/client/use-t";

import { REMOVE_LINK_CLASSES } from "./CodesPanel.constants";

interface AppliedCodeProps {
  label: string;
  code: string;
  detail?: ReactNode;
  error?: string | null;
  onRemove: (() => void) | null;
}

/** What's applied stays in view, with its real effect and a way to take it off. */
export function AppliedCode({ label, code, detail, error, onRemove }: AppliedCodeProps) {
  const t = useT();
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span className="grid gap-0.5">
        <span>
          <span className="text-ink-muted">{label}: </span>
          <span className="font-mono">{code}</span>
        </span>
        {detail}
        {error && (
          <span role="alert" className="text-xs text-danger">
            {error}
          </span>
        )}
      </span>
      {onRemove && (
        <button type="button" onClick={onRemove} className={REMOVE_LINK_CLASSES}>
          {t("common.remove")}
        </button>
      )}
    </div>
  );
}
