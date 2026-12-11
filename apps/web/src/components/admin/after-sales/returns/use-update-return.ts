"use client";

import { RETURN_STATUS_LABEL, type ReturnStatus } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";

export function useUpdateReturn() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReturnStatus }) =>
      endpoint("admin.returns.update", { params: { id }, body: { status } }),
    onSuccess: (r) => {
      toast({ title: `${r.number}: ${RETURN_STATUS_LABEL[r.status]}` });
      void queryClient.invalidateQueries({ queryKey: ["admin", "returns"] });
    },
    onError: (e) =>
      toast({
        title: "Couldn't update",
        description: e instanceof ApiError ? e.message : undefined,
        variant: "error",
      }),
  });
}
