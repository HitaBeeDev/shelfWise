"use client";

import type { AdminCollection, CollectionInput } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { routes } from "@/lib/routes";

/** Creates or updates; a new collection opens its own page. */
export function useSaveCollection(collection: AdminCollection | undefined) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  return async (values: CollectionInput) => {
    const saved = collection
      ? await endpoint("admin.collections.update", { params: { id: collection.id }, body: values })
      : await endpoint("admin.collections.create", { body: values });
    queryClient.setQueryData(adminKeys.collection(saved.id), saved);
    void queryClient.invalidateQueries({ queryKey: adminKeys.collections(), exact: true });
    toast({
      title: collection ? "Collection saved" : "Collection created",
      description: saved.live ? "It's on the homepage." : "It isn't on the homepage today.",
      variant: "success",
    });
    if (!collection) router.push(routes.admin.collection(saved.id));
  };
}
