"use client";

import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";

interface SubscribedProps {
  email: string;
  busy: boolean;
  onCancel: () => void;
}

export function Subscribed({ email, busy, onCancel }: SubscribedProps) {
  const t = useT();
  const rich = useRich();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-sm bg-success-soft px-3 py-2.5 text-sm">
      <p role="status" className="text-success">
        {rich("notify.willEmail", { b: <span className="font-medium" /> }, { email })}
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className="rounded-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
      >
        {t("common.cancel")}
      </button>
    </div>
  );
}
