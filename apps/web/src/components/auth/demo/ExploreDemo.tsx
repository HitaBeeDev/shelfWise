"use client";

import { useEffect } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { Arrow } from "@/components/shop/home/Arrow";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useT } from "@/i18n/client/use-t";
import { signedInDestination } from "@/lib/auth/signed-in-destination";
import { cn } from "@/lib/utils";

import { authErrorClass } from "../auth-styles";
import { useDemoSignIn } from "./use-demo-sign-in";

/**
 * The only way in: one press opens the visitor's own private copy of the demo account.
 */
export function ExploreDemo({ next }: { next: string }) {
  const t = useT();
  const localize = useLocalizeMessage();
  const router = useLocalizedRouter();
  const { user } = useUser();
  const { start, busy, error } = useDemoSignIn();

  // Already signed in (another tab, or the back button): go on.
  useEffect(() => {
    if (user) router.replace(signedInDestination(user, next));
  }, [user, next, router]);

  return (
    <div className="grid gap-4">
      <button
        type="button"
        disabled={busy}
        aria-busy={busy || undefined}
        onClick={start}
        className="group/demo flex h-[3.125rem] w-full items-center justify-between gap-4 bg-lime px-5 text-[0.8125rem] font-semibold tracking-[0.06em] text-[#171714] uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-[#d0dc66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.985] active:duration-[80ms] disabled:cursor-wait motion-reduce:transition-none"
      >
        <span aria-live="polite">{t(busy ? "demoGuest.starting" : "demoGuest.explore")}</span>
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
      <p className="text-[0.8125rem] leading-relaxed text-ink-muted">{t("demoGuest.privacy")}</p>
    </div>
  );
}
