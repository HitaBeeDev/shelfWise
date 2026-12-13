"use client";

import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import { CopyButton } from "@/components/shop/payments/TestCredentials/CopyButton";
import { useT } from "@/i18n/client/use-t";

export function DemoCredentials() {
  const t = useT();
  const { email, password } = DEMO_ACCOUNTS.guest;
  const rows = [
    { label: t("common.email"), value: email },
    { label: t("common.password"), value: password },
  ];
  return (
    <dl className="border-y border-line text-sm">
      {rows.map(({ label, value }) => (
        <div
          key={value}
          className="flex flex-wrap items-center gap-x-2 border-b border-line py-1 last:border-0"
        >
          <dt className="w-16 text-ink-muted">{label}</dt>
          <dd className="flex min-w-0 flex-1 items-center gap-x-2">
            <span className="min-w-0 flex-1 font-mono text-[0.8125rem] [overflow-wrap:anywhere] select-all max-[22.5rem]:text-xs">
              {value}
            </span>
            <CopyButton value={value} label={label} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
