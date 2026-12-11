"use client";

import { type Order } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { orderKeys } from "@/lib/query-keys/account-keys";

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
  const t = useT();
  const localize = useLocalizeMessage();
  const cancel = useMutation({
    mutationFn: () =>
      endpoint("orders.cancel", { params: { number: order.number }, body: { itemId } }),
    onSuccess: (next) => {
      queryClient.setQueryData(orderKeys.detail(order.number), next);
      setOpen(false);
      toast({
        title: t("orderActions.lineCancelled", { title }),
        description: t("orderActions.totalUpdated"),
      });
    },
    onError: (error) =>
      toast({
        title: t("orderActions.lineFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      }),
  });
  return (
    <>
      <Button variant="link" size="sm" onClick={() => setOpen(true)}>
        {t("orderActions.cancelLine")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("orderActions.cancelLineTitle", { title })}
        description={t("orderActions.cancelLineBody")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t("orderActions.keepIt")}
            </Button>
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
              {t("orderActions.cancelLine")}
            </Button>
          </>
        }
      />
    </>
  );
}
