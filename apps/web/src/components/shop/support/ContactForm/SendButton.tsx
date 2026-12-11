"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client/use-t";

export function SendButton({ busy, disabled }: { busy: boolean; disabled: boolean }) {
  const t = useT();
  return (
    <button
      type="submit"
      disabled={disabled}
      aria-busy={busy || undefined}
      className="group/send flex h-[3.125rem] items-center justify-between gap-8 justify-self-start bg-ink px-5 text-[0.8125rem] font-medium tracking-[0.06em] text-paper uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-ink/88 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.985] active:duration-[80ms] disabled:cursor-wait motion-reduce:transition-none"
    >
      <span aria-live="polite">{busy ? t("contact.sending") : t("contact.send")}</span>
      {busy ? (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      ) : (
        <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/send:translate-x-1 motion-reduce:transition-none" />
      )}
    </button>
  );
}
