"use client";

import {
  DEMO_TEST_CARDS,
  DEMO_TEST_IBANS,
  type SavedPaymentMethod,
  type SavedPaymentMethods as Methods,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { SettingsMotion, usePresenceList } from "@/components/account/settings/presence";
import { squareButton, WishlistDialog } from "@/components/account/wishlist/WishlistDialog";
import { useUser } from "@/components/providers/AuthProvider";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { paymentKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const isExpired = (month: number | null, year: number | null) => {
  if (!month || !year) return false;
  const now = new Date();
  return year * 12 + month - 1 < now.getFullYear() * 12 + now.getMonth();
};

/** A small neutral type mark, never a card picture: "VISA", "MC", "SEPA". */
const markFor = (m: SavedPaymentMethod) => {
  if (m.type === "sepa_debit") return "SEPA";
  const brand = (m.brand ?? "Card").toLowerCase();
  if (brand.startsWith("master")) return "MC";
  if (brand.startsWith("american") || brand === "amex") return "AMEX";
  return brand.slice(0, 4).toUpperCase();
};

/**
 * ★ Account → Payment methods (CHECKLIST 25.8), as quiet as Addresses: "Saved payment
 * methods" and the real count on an ink rule, then one row per method on thin rules: a
 * small neutral type mark, "Visa •••• 4242", the holder, expiry (or the SEPA mandate)
 * and "Test card", Remove on the right. Only what the API keeps is shown: brand, last 4,
 * expiry, holder; never a number or a code. There is no default and no "add" here:
 * methods are saved at checkout ("Save this card for next time").
 *
 * Removal asks first, in the compact dialog, and changes the list only once the API has
 * done it: the row fades (180ms), the others glide up (300ms), the count follows; the
 * payment step reads the same query. Under the list, the demo's test details, so anyone
 * can try the flow without real data.
 */
export function SavedPaymentMethods() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const t = useT();
  const localize = useLocalizeMessage();
  const headingId = useId();
  const key = paymentKeys.methods(user?.id ?? "");
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("payments.methods", { signal }),
    enabled: Boolean(user),
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("payments.removeMethod", { params: { id } }),
    onSuccess: (_, id) =>
      queryClient.setQueryData(key, (old: Methods | undefined) =>
        old ? { methods: old.methods.filter((m) => m.id !== id) } : old,
      ),
  });

  const data = query.data?.methods;
  const { shown, listRef } = usePresenceList(data);
  const [removing, setRemoving] = useState<{ open: boolean; method: SavedPaymentMethod | null }>({
    open: false,
    method: null,
  });
  const [failure, setFailure] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const count = data?.length ?? 0;

  const confirmRemove = async () => {
    if (!removing.method) return;
    setFailure(null);
    try {
      await remove.mutateAsync(removing.method.id);
      setRemoving((r) => ({ ...r, open: false }));
      setAnnounce(t("methods.removed"));
    } catch (error) {
      setFailure(error instanceof Error ? localize(error.message) : t("methods.removeFailed"));
    }
  };

  let body;
  if (query.isPending) {
    body = (
      <div className="grid gap-px py-2">
        <Skeleton className="h-16 rounded-none" />
        <Skeleton className="h-16 rounded-none" />
      </div>
    );
  } else if (query.isError && !data) {
    body = (
      <div className="py-6">
        <ErrorState title={t("methods.error")} onRetry={() => void query.refetch()} />
      </div>
    );
  } else if (shown.length === 0) {
    body = (
      <div data-st-in="" className="grid justify-items-start gap-1 pt-6">
        <p className="text-lg font-medium">{t("methods.empty")}</p>
        <p className="text-ink-muted">{t("methods.emptyHint")}</p>
      </div>
    );
  } else {
    body = (
      <ul ref={listRef} className="relative">
        {shown.map(({ item: m, leaving }) => {
          const expired = isExpired(m.expMonth, m.expYear);
          const card = m.type === "card";
          return (
            <li
              key={m.id}
              data-id={m.id}
              data-st-out={leaving ? "" : undefined}
              inert={leaving}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-4"
            >
              <span
                aria-hidden
                className="grid h-7 w-12 shrink-0 place-items-center border border-line text-[0.625rem] font-bold tracking-[0.06em]"
              >
                {markFor(m)}
              </span>
              <div className="grid min-w-0 flex-1 gap-0.5">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span className="tabular-nums">{m.label}</span>
                  {expired && (
                    <span className="border border-danger/40 px-1.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-danger uppercase">
                      {t("methods.expired")}
                    </span>
                  )}
                </p>
                <p className="text-sm text-ink-muted">
                  {[
                    m.holder,
                    card && m.expMonth && m.expYear
                      ? t("methods.expiresOn", {
                          date: `${String(m.expMonth).padStart(2, "0")}/${m.expYear}`,
                        })
                      : t("methods.mandate"),
                    t(card ? "methods.testCard" : "methods.testAccount"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFailure(null);
                  setRemoving({ open: true, method: m });
                }}
                className="ml-auto text-sm text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                {t("common.remove")}
                <span className="sr-only"> {m.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section aria-labelledby={headingId} className="pt-8 md:pt-10">
      <SettingsMotion />
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink pb-3">
        <h2 id={headingId} className="text-base font-medium">
          {t("methods.saved")}
        </h2>
        {count > 0 && (
          <p className="text-sm text-ink-muted tabular-nums">
            {t(count === 1 ? "methods.count.one" : "methods.count.other", { count })}
          </p>
        )}
      </div>
      {body}
      {!query.isPending && !(query.isError && !data) && <TestDetails />}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <WishlistDialog
        open={removing.open}
        onClose={() => setRemoving((r) => ({ ...r, open: false }))}
        heading="plain"
        title={t("methods.removeTitle")}
        description={t("methods.removeHint")}
        footer={
          <>
            <button
              type="button"
              data-autofocus=""
              onClick={() => setRemoving((r) => ({ ...r, open: false }))}
              className={squareButton("quiet")}
            >
              {t("orderActions.keepIt")}
            </button>
            <button
              type="button"
              onClick={() => void confirmRemove()}
              disabled={remove.isPending}
              aria-busy={remove.isPending || undefined}
              className={cn(
                squareButton(),
                "border-danger text-danger hover:bg-danger hover:text-paper",
              )}
            >
              {remove.isPending ? t("methods.removing") : t("common.remove")}
            </button>
          </>
        }
      >
        {removing.method && (
          <div className="grid gap-1 px-6 py-4 text-sm">
            <p className="font-medium tabular-nums">{removing.method.label}</p>
            <p className="text-ink-muted">{removing.method.holder}</p>
            {failure && (
              <p role="alert" className="mt-1 font-medium text-danger">
                {t("methods.removeFailed")}: {failure}
              </p>
            )}
          </div>
        )}
      </WishlistDialog>
    </section>
  );
}

/**
 * The demo's test details, so a visitor can try saving a method without real data: the
 * test cards and IBAN the demo provider knows (from the shared list), an example name,
 * expiry and CVC, and where to tick "Save this card for next time". A plain list on thin
 * rules; the numbers select in one click.
 */
function TestDetails() {
  const t = useT();
  const visa = DEMO_TEST_CARDS.find((c) => c.number.startsWith("4242"));
  const mastercard = DEMO_TEST_CARDS.find((c) => c.number.startsWith("5555"));
  const iban = DEMO_TEST_IBANS.find((i) => i.succeeds);
  const rows: [string, string, string?][] = [
    ...(visa ? [[t("methods.try.visa"), visa.number] as [string, string]] : []),
    ...(mastercard ? [[t("methods.try.mastercard"), mastercard.number] as [string, string]] : []),
    [t("methods.try.name"), t("methods.try.nameValue")],
    [t("methods.try.expiry"), "12/34", t("methods.try.expiryHint")],
    [t("methods.try.cvc"), "123", t("methods.try.cvcHint")],
    ...(iban ? [[t("methods.try.iban"), iban.iban] as [string, string]] : []),
  ];
  return (
    <section className="mt-6 grid gap-3 border-t border-line pt-5">
      <div className="grid gap-1">
        <h3 className="text-sm font-medium">{t("methods.try.title")}</h3>
        <p className="text-sm text-ink-muted">
          {t("methods.try.intro", { save: t("pay.saveCard") })}
        </p>
      </div>
      <dl className="grid max-w-xl text-sm">
        {rows.map(([label, value, hint]) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,10rem)_1fr] gap-4 border-b border-line py-2 last:border-0"
          >
            <dt className="text-ink-muted">{label}</dt>
            <dd>
              <span className={cn("select-all", /\d/.test(value) && "font-mono")}>{value}</span>
              {hint && <span className="text-ink-muted"> · {hint}</span>}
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
    </section>
  );
}
