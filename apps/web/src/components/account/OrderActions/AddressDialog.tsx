"use client";

import { type Order, orderDeliveryUpdateSchema } from "@shelfwise/shared";
import { FormProvider } from "react-hook-form";

import { AddressFields } from "@/components/form/AddressFields";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import { collectPaths } from "@/lib/forms/collect-paths";
import { useZodForm } from "@/lib/forms/use-zod-form";

export function AddressDialog({
  order,
  canChangeMethod,
  onClose,
  onSaved,
}: {
  order: Order;
  canChangeMethod: boolean;
  onClose: () => void;
  onSaved: (order: Order) => void;
}) {
  const form = useZodForm(orderDeliveryUpdateSchema, {
    defaultValues: {
      shippingAddress: { ...order.shippingAddress, line2: order.shippingAddress.line2 ?? "" },
      deliveryNote: order.deliveryNote ?? "",
      shippingMethod: order.shippingMethod,
    },
  });
  const t = useT();
  const submit = form.handleSubmit(async (values) => {
    try {
      onSaved(
        await endpoint("orders.updateDelivery", {
          params: { number: order.number },
          body: canChangeMethod ? values : { ...values, shippingMethod: undefined },
        }),
      );
    } catch (error) {
      applyServerErrors(error, form.setError, collectPaths(form.getValues()));
    }
  });
  return (
    <Dialog open onClose={onClose} title={t("orderActions.changeDelivery")} className="max-w-xl">
      <FormProvider {...form}>
        <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
          {order.deliveryPoint && (
            <p className="text-sm text-ink-muted">{t("orderActions.replacesPoint")}</p>
          )}
          <AddressFields prefix="shippingAddress" />
          <FormField name="deliveryNote" label={t("orderActions.note")}>
            {(field) => <Input maxLength={200} {...field} />}
          </FormField>
          {canChangeMethod && (
            <FormField name="shippingMethod" label={t("orderActions.shipping")}>
              {(field) => (
                <select
                  {...field}
                  className="h-10 rounded-sm border border-line-strong bg-surface px-2 text-sm pointer-coarse:text-base"
                >
                  <option value="STANDARD">{t("orderActions.standard")}</option>
                  <option value="EXPRESS">{t("orderActions.express")}</option>
                </select>
              )}
            </FormField>
          )}
          <FormRootError />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              {t("common.save")}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  );
}
