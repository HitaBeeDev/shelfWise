"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { broadcastSession, refreshAccessToken } from "@/lib/auth/refresh";
import { setSession } from "@/lib/auth/session-store";
import { API_ORIGIN } from "@/lib/env";
import { cn } from "@/lib/utils";

interface MockSettings {
  latencyMs: number;
  failAll: boolean;
  empty: boolean;
}

type SessionChoice = "signed-out" | "customer" | "admin";

const SESSION_OPTIONS: { value: SessionChoice; label: string }[] = [
  { value: "signed-out", label: "Signed out" },
  { value: "customer", label: "Customer" },
  { value: "admin", label: "Admin" },
];

async function mockFetch(path: string, init?: RequestInit) {
  return fetch(`${API_ORIGIN}/__mock/${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

/**
 * Dev-only control panel for the mock API: who's signed in, and slow / failing / empty
 * responses so every loading, error and empty state can be seen on purpose.
 */
export function MockToolbar() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<MockSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const { user, status } = useUser();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    void mockFetch("settings")
      .then((res) => res.json() as Promise<MockSettings>)
      .then(setSettings)
      .catch(() => setSettings(null));
  }, [open]);

  const refetchEverything = useCallback(() => queryClient.invalidateQueries(), [queryClient]);

  const update = async (patch: Partial<MockSettings>) => {
    const res = await mockFetch("settings", { method: "PUT", body: JSON.stringify(patch) });
    setSettings((await res.json()) as MockSettings);
    await refetchEverything();
  };

  const switchSession = async (as: SessionChoice) => {
    setBusy(true);
    try {
      await mockFetch("session", { method: "POST", body: JSON.stringify({ as }) });
      if (as === "signed-out") {
        setSession(null);
        broadcastSession(null);
      } else {
        await refreshAccessToken();
      }
      // Not clear(): that detaches on-screen queries. reset drops data and refetches.
      await queryClient.resetQueries();
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setBusy(true);
    try {
      const res = await mockFetch("reset", { method: "POST" });
      setSettings((await res.json()) as MockSettings);
      await refetchEverything();
    } finally {
      setBusy(false);
    }
  };

  const current: SessionChoice =
    status !== "authenticated" ? "signed-out" : user?.role === "ADMIN" ? "admin" : "customer";
  const active = settings && (settings.latencyMs > 0 || settings.failAll || settings.empty);

  return (
    <div className="fixed bottom-3 left-20 z-60 font-sans text-xs">
      {open ? (
        <div
          role="dialog"
          aria-label="Mock API toolbar"
          className="grid w-72 gap-3 rounded-md border border-line-strong bg-surface p-3 text-ink shadow-lg"
        >
          <header className="flex items-center justify-between">
            <span className="font-semibold">🧪 Mock API</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xs px-1.5 text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
            >
              Close
            </button>
          </header>

          <fieldset className="grid gap-1.5" disabled={busy}>
            <legend className="mb-1 font-medium text-ink-muted">Session</legend>
            <div className="grid grid-cols-3 gap-1">
              {SESSION_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={current === option.value}
                  onClick={() => void switchSession(option.value)}
                  className="rounded-xs border border-line px-1.5 py-1 hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
                >
                  {option.label}
                </button>
              ))}
            </div>
            {user && <p className="truncate text-ink-muted">{user.email}</p>}
          </fieldset>

          <fieldset className="grid gap-1.5" disabled={!settings || busy}>
            <legend className="mb-1 font-medium text-ink-muted">Responses</legend>
            {(
              [
                [
                  "Slow (2 s)",
                  settings?.latencyMs === 2000,
                  () => update({ latencyMs: settings?.latencyMs ? 0 : 2000 }),
                ],
                [
                  "Fail everything (500)",
                  settings?.failAll,
                  () => update({ failAll: !settings?.failAll }),
                ],
                ["Empty lists", settings?.empty, () => update({ empty: !settings?.empty })],
              ] as const
            ).map(([label, checked, toggle]) => (
              <label key={label} className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(checked)}
                  onChange={() => void toggle()}
                  className="size-3.5 accent-accent"
                />
                {label}
              </label>
            ))}
          </fieldset>

          <button
            type="button"
            disabled={busy}
            onClick={() => void reset()}
            className="rounded-xs border border-line px-2 py-1 text-left hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
          >
            Reset data (books, carts, orders)
          </button>

          <p className="leading-relaxed text-ink-muted">
            Logins: <code className="font-mono">reader@shelfwise.test</code> /{" "}
            <code className="font-mono">shelfwise-reader</code>, admin{" "}
            <code className="font-mono">admin@shelfwise.test</code> /{" "}
            <code className="font-mono">shelfwise-admin</code>. Checkout with an email starting with{" "}
            <code className="font-mono">decline</code> fails the payment.
          </p>
          {settings === null && (
            <p role="alert" className="text-danger">
              Mock API not reachable. Is <code className="font-mono">pnpm dev:mock</code> running?
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "rounded-full border px-3 py-1.5 font-medium shadow-md focus-visible:outline-2 focus-visible:outline-ring",
            active
              ? "border-warning bg-warning-soft text-warning"
              : "border-line-strong bg-surface text-ink",
          )}
        >
          🧪 Mock{active ? " · altered" : ""}
        </button>
      )}
    </div>
  );
}
