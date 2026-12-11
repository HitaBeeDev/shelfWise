"use client";

import { type Order, type UpdateOrderStatusInput } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { adminKeys } from "@/lib/query-keys/admin-keys";

export const SUCCESS: Record<UpdateOrderStatusInput["action"], string> = {
  FULFIL: "Marked as fulfilled",
  SHIP: "Marked as shipped",
  DELIVER: "Marked as delivered",
  CANCEL: "Order cancelled",
};

export function useUpdateStatus(order: Order) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: UpdateOrderStatusInput) =>
      endpoint("admin.orders.updateStatus", { params: { id: order.id }, body: input }),
    onSuccess: (updated, input) => {
      queryClient.setQueryData(adminKeys.order(updated.id), updated);
      // The row's status, the KPIs and the inventory all move with it.
      void queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast({
        title:
          input.action === "CANCEL" && updated.status === "REFUNDED"
            ? "Order cancelled and refunded"
            : SUCCESS[input.action],
        description: order.number,
        variant: "success",
      });
    },
    onError: (error) => {
      // 409: someone else moved the order first. Show the fresh state.
      if (error instanceof ApiError && error.statusCode === 409) {
        void queryClient.invalidateQueries({ queryKey: adminKeys.order(order.id) });
      }
      toast({
        title: "Couldn't update the order",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      });
    },
  });
}
