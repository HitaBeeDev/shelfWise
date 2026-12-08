"use client";

import { DEMO_TEST_CARDS, DEMO_TEST_IBANS } from "@shelfwise/shared";
import { useEffect, useId, useRef, useState } from "react";

import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** How long the check stays after a copy. */
const COPIED_MS = 1500;

/**
 * ★ "Try it with test details": the demo's test credentials, so a visitor can save a
 * method without hunting for them. The cards and IBAN come from the shared lists the demo
 * provider checks (4242… and 5555… succeed, DE89… is accepted); an example name, expiry
 * and CVC. Each value has a quiet copy control.
 *
 * A disclosure: open by default while nothing is saved, folded once something is (the
 * reader's own toggle wins after that). The panel grows to its natural height (280ms,
 * grid rows 0fr → 1fr), its contents fade (180ms), the chevron turns (200ms); folded,
 * the contents are inert. Reduced motion: it simply opens and closes.
 */
export function TestDetails({ defaultOpen }: { defaultOpen: boolean }) {
  const t = useT();
  const panelId = useId();
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? defaultOpen;

  const visa = DEMO_TEST_CARDS.find((c) => c.number.startsWith("4242"));
  const mastercard = DEMO_TEST_CARDS.find((c) => c.number.startsWith("5555"));
  const iban = DEMO_TEST_IBANS.find((i) => i.succeeds);
  const rows: { label: string; value: string; mono: boolean; hint?: string }[] = [
    ...(visa ? [{ label: t("methods.try.visa"), value: visa.number, mono: true }] : []),
    ...(mastercard
      ? [{ label: t("methods.try.mastercard"), value: mastercard.number, mono: true }]
      : []),
    { label: t("methods.try.name"), value: t("methods.try.nameValue"), mono: false },
    {
      label: t("methods.try.expiry"),
      value: "12/34",
      mono: true,
      hint: t("methods.try.expiryHint"),
    },
    { label: t("methods.try.cvc"), value: "123", mono: true, hint: t("methods.try.cvcHint") },
    ...(iban ? [{ label: t("methods.try.iban"), value: iban.iban, mono: true }] : []),
  ];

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
            <dl className="grid max-w-xl text-sm">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-4 border-b border-line py-1.5 last:border-0"
                >
                  <dt className="text-ink-muted">{row.label}</dt>
                  <dd className="flex min-w-0 flex-wrap items-center gap-x-2">
                    <span className={cn("select-all", row.mono && "font-mono")}>{row.value}</span>
                    <CopyButton value={row.value} label={row.label} />
                    {row.hint && <span className="text-xs text-ink-muted">{row.hint}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-ink-muted">{t("methods.demoNote")}</p>
            <Link
              href={routes.cart()}
              className="justify-self-start text-sm font-medium underline decoration-ink/30 underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {t("methods.try.cart")} <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

type CopyState = "idle" | "copied" | "failed";

/**
 * A quiet copy control: the copy icon turns into a check for 1.5s (150ms crossfade) and
 * a polite live region says "Copied"; if the clipboard refuses (no permission, an old
 * browser), it says so and the value stays selectable by hand.
 */
function CopyButton({ value, label }: { value: string; label: string }) {
  const t = useT();
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), COPIED_MS);
  };

  const icon =
    "absolute inset-0 m-auto size-3.5 transition-[opacity,scale] duration-150 ease-page motion-reduce:transition-none";
  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={t("methods.try.copy", { label })}
        className="relative grid size-7 shrink-0 place-items-center text-ink-muted transition-colors duration-(--motion-fast) hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
      >
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(icon, state === "copied" ? "scale-75 opacity-0" : "opacity-100")}
        >
          <rect
            x="5.5"
            y="5.5"
            width="8"
            height="8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path d="M10.5 3.5v-1h-8v8h1" fill="none" stroke="currentColor" strokeWidth="1.25" />
        </svg>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={cn(
            icon,
            "text-ink",
            state === "copied" ? "opacity-100" : "scale-75 opacity-0",
          )}
        >
          <path
            d="M3 8.5l3 3 7-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          />
        </svg>
      </button>
      <span role="status" className={cn("text-xs", state === "failed" ? "text-danger" : "sr-only")}>
        {state === "copied"
          ? t("methods.try.copied")
          : state === "failed"
            ? t("methods.try.copyFailed")
            : ""}
      </span>
    </>
  );
}
