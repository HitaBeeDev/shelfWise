"use client";

import { type ReactNode } from "react";

import { useT } from "@/i18n/client/use-t";

/**
 */
export function OptInRow({ body, children }: { body: string; children: ReactNode }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-ink/20 pb-5">
      <div className="grid max-w-2xl gap-1">
        <p className="text-xs font-black tracking-[0.02em] uppercase">
          {t("personal.optIn.title")}
        </p>
        <p className="text-sm text-pretty text-ink-muted">{body}</p>
      </div>
      {children}
    </div>
  );
}
