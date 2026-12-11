"use client";

import { useId } from "react";

import { SettingsMotion } from "@/components/account/settings/presence/SettingsMotion";
import { usePresenceList } from "@/components/account/settings/presence/use-presence-list";
import { useT } from "@/i18n/client/use-t";

import { MethodsBody } from "./list/MethodsBody";
import { RemoveMethodDialog } from "./remove/RemoveMethodDialog";
import { useMethodRemoval } from "./remove/use-method-removal";
import { TestDetails } from "./TestDetails";
import { useSavedPaymentMethods } from "./use-saved-payment-methods";

/** No "add" here: methods are saved at checkout. */
export function SavedPaymentMethods() {
  const t = useT();
  const headingId = useId();
  const { query, remove } = useSavedPaymentMethods();
  const methods = query.data?.methods;
  const { shown, listRef } = usePresenceList(methods);
  const removal = useMethodRemoval(remove.mutateAsync);
  const failed = query.isError && !methods;
  const count = methods?.length ?? 0;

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
      <MethodsBody
        pending={query.isPending}
        failed={failed}
        onRetry={() => void query.refetch()}
        shown={shown}
        listRef={listRef}
        onRemove={removal.request}
      />
      {!query.isPending && !failed && <TestDetails defaultOpen={count === 0} />}
      <p aria-live="polite" className="sr-only">
        {removal.announcement}
      </p>
      <RemoveMethodDialog
        open={removal.open}
        method={removal.method}
        failure={removal.failure}
        pending={remove.isPending}
        onClose={removal.close}
        onConfirm={() => void removal.confirm()}
      />
    </section>
  );
}
