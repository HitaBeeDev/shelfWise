"use client";

import { Disclosure } from "@/components/account/settings/Disclosure";
import { CopyButton } from "@/components/shop/payments/TestCredentials/CopyButton";
import { TestCredentialList } from "@/components/shop/payments/TestCredentials/TestCredentialList";
import { type TestCredential } from "@/components/shop/payments/TestCredentials/TestCredentials.types";
import { useTestCredentials } from "@/components/shop/payments/TestCredentials/use-test-credentials";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { textAction } from "../../checkout-styles";

/**
 * "Use" fills the form but never sends it.
 */
export function TestCredentials({
  rows,
  extra,
  className,
}: {
  rows: { key: string; label: string; value: string; onUse: () => void }[];
  extra: TestCredential["id"][];
  className?: string;
}) {
  const t = useT();
  const shared = useTestCredentials().filter((r) => extra.includes(r.id));
  return (
    <Disclosure label={t("pay.testDetails")} className={className}>
      <dl className="grid text-sm text-ink">
        {rows.map((row) => (
          <div
            key={row.key}
            className="grid gap-x-4 border-b border-line py-1.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
          >
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="flex flex-wrap items-center gap-x-2">
              <span className="font-mono select-all">{row.value}</span>
              <CopyButton value={row.value} label={row.label} />
              <button type="button" onClick={row.onUse} className={cn(textAction, "text-xs")}>
                {t("pay.useTest")}
                <span className="sr-only"> {row.value}</span>
              </button>
            </dd>
          </div>
        ))}
      </dl>
      <TestCredentialList rows={shared} />
    </Disclosure>
  );
}
