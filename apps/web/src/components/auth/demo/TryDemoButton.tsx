"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { authErrorClass } from "../auth-styles";
import { useDemoSignIn } from "./use-demo-sign-in";

export function TryDemoButton() {
  const t = useT();
  const localize = useLocalizeMessage();
  const { start, busy, error } = useDemoSignIn();
  return (
    <>
      <button
        type="button"
        disabled={busy}
        aria-busy={busy || undefined}
        onClick={start}
        className="group/demo flex h-[3.125rem] w-full items-center justify-between gap-4 border border-ink px-5 text-[0.8125rem] font-semibold tracking-[0.06em] text-ink uppercase transition-[background-color,color] duration-[180ms] ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-wait motion-reduce:transition-none"
      >
        <span aria-live="polite">{t(busy ? "demoGuest.starting" : "demoGuest.try")}</span>
        {busy ? (
          <span
            aria-hidden
            className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
          />
        ) : (
          <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/demo:translate-x-1 motion-reduce:transition-none" />
        )}
      </button>
      {error && (
        <p role="alert" className={cn("px-3 py-2 text-sm", authErrorClass)}>
          {localize(error.message)}
        </p>
      )}
    </>
  );
}
