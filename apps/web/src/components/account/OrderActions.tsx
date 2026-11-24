"use client";

import { type Order, orderChangeWindow, orderDeliveryUpdateSchema } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { FormProvider } from "react-hook-form";

import { AddressFields } from "@/components/form/AddressFields";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { applyServerErrors, collectPaths, useZodForm } from "@/lib/forms";
import { cartKeys, orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

/**
 * ★ What the customer can do with an order (CHECKLIST 25.9), by the shared
 * `orderChangeWindow()`: buy again, cancel (before the money is taken), change the
 * address (until packed), return or report a problem, contact support. When something
 * isn't possible any more, the page says why instead of hiding it silently.
 */
export function OrderActions({ order }: { order: Order }) {
  const changes = orderChangeWindow(order.status);
  const queryClient = useQueryClient();
  const toast = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [editAddress, setEditAddress] = useState(false);

  const setOrder = (next: Order) => {
    queryClient.setQueryData(orderKeys.detail(order.number), next);
    void queryClient.invalidateQueries({ queryKey: orderKeys.list() });
  };
  const fail = (title: string) => (error: unknown) =>
    toast({
      title,
      description: error instanceof ApiError ? error.message : undefined,
      variant: "error",
    });

  const cancel = useMutation({
    mutationFn: () => endpoint("orders.cancel", { params: { number: order.number }, body: {} }),
    onSuccess: (next) => {
      setOrder(next);
      setConfirmCancel(false);
      toast({ title: "Order cancelled", description: "Nothing was charged." });
    },
    onError: fail("Couldn't cancel the order"),
  });
  const buyAgain = useMutation({
    mutationFn: () => endpoint("orders.buyAgain", { params: { number: order.number } }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
      toast({
        title: result.added.length > 0 ? "Added to your cart" : "Nothing could be added",
        description: [
          result.added.map((a) => `${a.quantity} × ${a.title}`).join(", "),
          result.skipped.map((s) => `${s.title}: ${s.reason}`).join(" "),
        ]
          .filter(Boolean)
          .join(" · "),
      });
    },
    onError: fail("Couldn't add the books"),
  });

  const returnable = order.status === "DELIVERED" || order.status === "SHIPPED";

  return (
    <section aria-labelledby="actions-heading" className="grid gap-3">
      <h2 id="actions-heading" className="sr-only">
        What you can do
      </h2>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          loading={buyAgain.isPending}
          onClick={() => buyAgain.mutate()}
        >
          Buy again
        </Button>
        {changes.canChangeAddress && (
          <Button variant="secondary" size="sm" onClick={() => setEditAddress(true)}>
            Change address
          </Button>
        )}
        {changes.canCancel && (
          <Button variant="secondary" size="sm" onClick={() => setConfirmCancel(true)}>
            Cancel order
          </Button>
        )}
        {returnable && (
          <Link
            href={routes.accountOrderReturn(order.number)}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Return or report a problem
          </Link>
        )}
        <Link
          href={routes.support(order.number)}
          className={buttonClasses({ variant: "ghost", size: "sm" })}
        >
          Contact support about this order
        </Link>
      </div>
      {changes.reason && <p className="text-sm text-ink-muted">{changes.reason}</p>}

      <Dialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel this order?"
        description="Every book on it is cancelled. You haven't been charged, and nothing will be."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmCancel(false)}>
              Keep the order
            </Button>
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
              Cancel order
            </Button>
          </>
        }
      />
      {editAddress && (
        <AddressDialog
          order={order}
          canChangeMethod={changes.canChangeMethod}
          onClose={() => setEditAddress(false)}
          onSaved={(next) => {
            setOrder(next);
            setEditAddress(false);
            toast({ title: "Delivery details updated" });
          }}
        />
      )}
    </section>
  );
}

/** The new address (and note; the method too while unpaid). */
function AddressDialog({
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
    <Dialog open onClose={onClose} title="Change delivery details" className="max-w-xl">
      <FormProvider {...form}>
        <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
          {order.deliveryPoint && (
            <p className="text-sm text-ink-muted">
              A new address replaces the DHL pickup point: the parcel comes to your door.
            </p>
          )}
          <AddressFields prefix="shippingAddress" />
          <FormField name="deliveryNote" label="Note for the driver (optional)">
            {(field) => <Input maxLength={200} {...field} />}
          </FormField>
          {canChangeMethod && (
            <FormField name="shippingMethod" label="Shipping">
              {(field) => (
                <select
                  {...field}
                  className="h-10 rounded-sm border border-line-strong bg-surface px-2 text-sm"
                >
                  <option value="STANDARD">Standard</option>
                  <option value="EXPRESS">Express</option>
                </select>
              )}
            </FormField>
          )}
          <FormRootError />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Save
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  );
}

/** "Cancel this book" on one line, before the money is taken. */
export function CancelLineButton({
  order,
  itemId,
  title,
}: {
  order: Order;
  itemId: string;
  title: string;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const cancel = useMutation({
    mutationFn: () =>
      endpoint("orders.cancel", { params: { number: order.number }, body: { itemId } }),
    onSuccess: (next) => {
      queryClient.setQueryData(orderKeys.detail(order.number), next);
      setOpen(false);
      toast({ title: `“${title}” cancelled`, description: "The total was updated." });
    },
    onError: (error) =>
      toast({
        title: "Couldn't cancel this book",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      }),
  });
  return (
    <>
      <Button variant="link" size="sm" onClick={() => setOpen(true)}>
        Cancel this book
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Cancel “${title}”?`}
        description="It leaves the order and the total goes down; the other books stay."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Keep it
            </Button>
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
              Cancel this book
            </Button>
          </>
        }
      />
    </>
  );
}
