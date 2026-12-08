"use client";

import { DEMO_TEST_CARDS, DEMO_TEST_IBANS } from "@shelfwise/shared";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

const COPIED_MS = 1500;

export interface TestCredential {
  id: "visa" | "mastercard" | "name" | "expiry" | "cvc" | "iban";
  label: string;
  value: string;
  mono: boolean;
  hint?: string;
}

/**
 * From the shared lists the demo provider checks, so they always work. One source for every
 * place the demo shows them.
 */
export function useTestCredentials(): TestCredential[] {
  const t = useT();
  const visa = DEMO_TEST_CARDS.find((c) => c.number.startsWith("4242"));
  const mastercard = DEMO_TEST_CARDS.find((c) => c.number.startsWith("5555"));
  const iban = DEMO_TEST_IBANS.find((i) => i.succeeds);
  return [
    ...(visa
      ? [{ id: "visa" as const, label: t("methods.try.visa"), value: visa.number, mono: true }]
      : []),
    ...(mastercard
      ? [
          {
            id: "mastercard" as const,
            label: t("methods.try.mastercard"),
            value: mastercard.number,
            mono: true,
          },
        ]
      : []),
    { id: "name", label: t("methods.try.name"), value: t("methods.try.nameValue"), mono: false },
    {
      id: "expiry",
      label: t("methods.try.expiry"),
      value: "12/34",
      mono: true,
      hint: t("methods.try.expiryHint"),
    },
    {
      id: "cvc",
      label: t("methods.try.cvc"),
      value: "123",
      mono: true,
      hint: t("methods.try.cvcHint"),
    },
    ...(iban
      ? [{ id: "iban" as const, label: t("methods.try.iban"), value: iban.iban, mono: true }]
      : []),
  ];
}

/**
 */
export function TestCredentialList({
  rows,
  action,
  className,
}: {
  rows: TestCredential[];
  action?: (row: TestCredential) => ReactNode;
  className?: string;
}) {
  return (
    <dl className={cn("grid text-sm", className)}>
      {rows.map((row) => (
        <div
          key={row.id}
          className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-4 border-b border-line py-1.5 last:border-0"
        >
          <dt className="text-ink-muted">{row.label}</dt>
          <dd className="flex min-w-0 flex-wrap items-center gap-x-2">
            <span className={cn("select-all", row.mono && "font-mono")}>{row.value}</span>
            <CopyButton value={row.value} label={row.label} />
            {action?.(row)}
            {row.hint && <span className="text-xs text-ink-muted">{row.hint}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type CopyState = "idle" | "copied" | "failed";

/**
 * If the clipboard refuses, it says so and the value stays selectable by hand.
 */
export function CopyButton({ value, label }: { value: string; label: string }) {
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
