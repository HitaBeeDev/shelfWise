"use client";

import type { Order } from "@shelfwise/shared";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";

interface CancelOrderDialogProps {
  orderNumber: string;
  open: boolean;
  onClose: () => void;
  onCancelled: (next: Order) => void;
}

export function CancelOrderDialog({
  orderNumber,
  open,
  onClose,
  onCancelled,
}: CancelOrderDialogProps) {
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  const cancel = useMutation({
    mutationFn: () => endpoint("orders.cancel", { params: { number: orderNumber }, body: {} }),
    onSuccess: (next) => {
      onCancelled(next);
      onClose();
      toast({ title: t("orderActions.cancelled"), description: t("orderActions.nothingCharged") });
    },
    onError: (error) =>
      toast({
        title: t("orderActions.cancelFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      }),
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("orderActions.cancelTitle")}
      description={t("orderActions.cancelBody")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("orderActions.keep")}
          </Button>
          <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
            {t("orderActions.cancel")}
          </Button>
        </>
      }
    />
  );
}
