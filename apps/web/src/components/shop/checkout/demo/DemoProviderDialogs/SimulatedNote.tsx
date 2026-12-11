"use client";

import { useT } from "@/i18n/client/use-t";

/*
 * Each dialog says plainly it is a simulation. No provider branding: plain text labels
 * only.
 */

export function SimulatedNote({ what }: { what: string }) {
  const t = useT();
  return (
    <p className="rounded-sm border border-dashed border-line-strong px-3 py-2 text-xs text-ink-muted">
      {t("sim.note", { what })}
    </p>
  );
}
