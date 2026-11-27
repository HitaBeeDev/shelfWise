"use client";

import {
  ADDRESS_LABEL_MAX,
  SAVED_ADDRESSES_MAX,
  type SavedAddress,
  type SavedAddressInput,
  savedAddressInputSchema,
} from "@shelfwise/shared";
import { useState } from "react";
import { FormProvider } from "react-hook-form";

import { AddressFields } from "@/components/form/AddressFields";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { AddressBlock } from "@/components/shop/AddressBlock";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { applyServerErrors, collectPaths, useZodForm } from "@/lib/forms";

import { useSavedAddresses } from "./use-saved-addresses";

/**
 * ★ Account → Addresses (CHECKLIST 25.7): the saved addresses, default first, each with
 * Edit, Make default and Delete; "Add an address" up to 10. Checkout offers them for
 * shipping and billing.
 */
export function AddressBook() {
  const book = useSavedAddresses();
  const toast = useToast();
  const [editing, setEditing] = useState<string | null>(null); // an address id, "new" or none
  const t = useT();
  const localize = useLocalizeMessage();

  if (book.query.isPending) return <Skeleton className="h-64 w-full" />;
  if (book.query.isError) {
    return <ErrorState title={t("addresses.error")} onRetry={() => void book.query.refetch()} />;
  }
  const { addresses } = book;
  const full = addresses.length >= SAVED_ADDRESSES_MAX;
  const fail = (title: string) => (error: unknown) =>
    toast({
      title,
      description: error instanceof Error ? localize(error.message) : undefined,
      variant: "error",
    });

  return (
    <div className="grid gap-6">
      {addresses.length === 0 && editing !== "new" ? (
        <EmptyState
          title={t("addresses.empty")}
          description={t("addresses.emptyHint")}
          action={
            <Button type="button" onClick={() => setEditing("new")}>
              {t("addresses.add")}
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) =>
            editing === a.id ? (
              <li key={a.id} className="sm:col-span-2">
                <AddressForm
                  title={t("addresses.edit")}
                  initial={a}
                  onCancel={() => setEditing(null)}
                  onSubmit={({ isDefault: _d, ...body }) =>
                    book.update.mutateAsync({
                      id: a.id,
                      body: { ...body, line2: body.line2 ?? "", label: body.label ?? "" },
                    })
                  }
                  onDone={() => setEditing(null)}
                />
              </li>
            ) : (
              <li
                key={a.id}
                className="grid content-start gap-3 rounded-md border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-ink">{a.label ?? t("addresses.address")}</p>
                  {a.isDefault && <Badge variant="accent">{t("addresses.default")}</Badge>}
                </div>
                <AddressBlock address={a} className="text-sm text-ink" />
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <Button type="button" variant="link" size="sm" onClick={() => setEditing(a.id)}>
                    {t("common.edit")}
                    <span className="sr-only"> {a.label ?? a.line1}</span>
                  </Button>
                  {!a.isDefault && (
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className="text-ink-muted"
                      onClick={() =>
                        book.update.mutate(
                          { id: a.id, body: { isDefault: true } },
                          { onError: fail(t("addresses.defaultFailed")) },
                        )
                      }
                    >
                      {t("addresses.makeDefault")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="text-ink-muted hover:text-danger"
                    onClick={() =>
                      book.remove.mutate(a.id, { onError: fail(t("addresses.deleteFailed")) })
                    }
                  >
                    {t("common.delete")}
                    <span className="sr-only"> {a.label ?? a.line1}</span>
                  </Button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      {editing === "new" ? (
        <AddressForm
          title={t("addresses.new")}
          offerDefault={addresses.length > 0}
          onCancel={() => setEditing(null)}
          onSubmit={(body) => book.add.mutateAsync(body)}
          onDone={() => setEditing(null)}
        />
      ) : (
        addresses.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={full}
              onClick={() => setEditing("new")}
            >
              {t("addresses.add")}
            </Button>
            <p className="text-sm text-ink-muted">
              {full
                ? t("addresses.full", { max: SAVED_ADDRESSES_MAX })
                : t("addresses.count", { count: addresses.length, max: SAVED_ADDRESSES_MAX })}
            </p>
          </div>
        )
      )}
    </div>
  );
}

const EMPTY: SavedAddressInput = {
  label: "",
  fullName: "",
  line1: "",
  line2: "",
  postalCode: "",
  city: "",
  country: "DE",
};

/** Add or edit: the label, the address fields, and (adding) "Make this my default". */
function AddressForm({
  title,
  initial,
  offerDefault = false,
  onSubmit,
  onCancel,
  onDone,
}: {
  title: string;
  initial?: SavedAddress;
  offerDefault?: boolean;
  onSubmit: (body: SavedAddressInput) => Promise<unknown>;
  onCancel: () => void;
  onDone: () => void;
}) {
  const form = useZodForm(savedAddressInputSchema, {
    defaultValues: initial
      ? {
          label: initial.label ?? "",
          fullName: initial.fullName,
          line1: initial.line1,
          line2: initial.line2 ?? "",
          postalCode: initial.postalCode,
          city: initial.city,
          country: initial.country,
        }
      : EMPTY,
  });
  const t = useT();
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      onDone();
    } catch (error) {
      applyServerErrors(error, form.setError, collectPaths(form.getValues()));
    }
  });
  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-label={title}
        onSubmit={(e) => void submit(e)}
        className="grid gap-4 rounded-md border border-line bg-surface p-5"
      >
        <h2 className="font-serif text-xl">{title}</h2>
        <FormField name="label" label={t("addresses.label")} hint={t("addresses.labelHint")}>
          {(field) => <Input maxLength={ADDRESS_LABEL_MAX} {...field} />}
        </FormField>
        <AddressFields />
        {offerDefault && (
          <Checkbox {...form.register("isDefault")} label={t("addresses.makeMyDefault")} />
        )}
        <FormRootError />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={form.formState.isSubmitting}>
            {t("addresses.save")}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
