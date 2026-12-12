"use client";

import { useId, useState } from "react";

import { TestCredentialList } from "@/components/shop/payments/TestCredentials/TestCredentialList";
import { useTestCredentials } from "@/components/shop/payments/TestCredentials/use-test-credentials";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * The values come from the shared lists the demo provider checks, so they always work.
 * Open by default only while nothing is saved.
 */
export function TestDetails({ defaultOpen }: { defaultOpen: boolean }) {
  const t = useT();
  const panelId = useId();
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? defaultOpen;

  const rows = useTestCredentials();

  return (
    <section className="mt-4 border-t border-line">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setToggled(!open)}
          className="group flex w-full items-baseline gap-x-3 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
        >
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className={cn(
              "size-3.5 shrink-0 translate-y-0.5 text-ink-muted transition-transform duration-200 ease-page group-hover:text-ink motion-reduce:transition-none",
              open && "rotate-90",
            )}
          >
            <path d="M6 3.5l4.5 4.5L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span className="text-sm font-medium">{t("methods.try.title")}</span>
          <span className="hidden text-sm text-ink-muted sm:inline">{t("methods.try.lede")}</span>
        </button>
      </h3>
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows] duration-280 ease-page motion-reduce:transition-none",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-opacity duration-180 ease-page motion-reduce:transition-none",
            open ? "opacity-100" : "opacity-0",
          )}
        >
          <div className="grid gap-2.5 pb-1 pl-6.5">
            <p className="text-sm text-ink-muted">
              {t("methods.try.intro", { save: t("pay.saveCard") })}
            </p>
            <TestCredentialList rows={rows} className="max-w-xl" />
            <p className="text-xs text-ink-muted">{t("methods.demoNote")}</p>
            <Link
              href={routes.cart()}
              className="justify-self-start text-sm font-medium underline decoration-ink/30 underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink pointer-coarse:py-1"
            >
              {t("methods.try.cart")} <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
