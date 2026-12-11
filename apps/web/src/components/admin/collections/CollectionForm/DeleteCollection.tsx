"use client";

import { type AdminCollection } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { routes } from "@/lib/routes";

export function DeleteCollection({ collection }: { collection: AdminCollection }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const remove = useMutation({
    mutationFn: () => endpoint("admin.collections.delete", { params: { id: collection.id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.collections() });
      toast({ title: "Collection deleted", description: collection.title, variant: "success" });
      router.push(routes.admin.collections());
    },
    onError: (error) =>
      toast({
        title: "Couldn't delete it",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      }),
  });
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Delete collection
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Delete this collection?"
        description={`“${collection.title}” leaves the homepage and its page stops working. The books stay in the shop.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep it
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
              Delete
            </Button>
          </>
        }
      />
    </>
  );
}
