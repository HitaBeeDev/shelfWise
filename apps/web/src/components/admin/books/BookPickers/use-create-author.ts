"use client";

import { useMutation } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";

export function useCreateAuthor(onCreated: (author: { id: string; name: string }) => void) {
  const toast = useToast();
  return useMutation({
    mutationFn: (name: string) => endpoint("admin.authors.create", { body: { name, bio: null } }),
    onSuccess: (author) => {
      onCreated(author);
      toast({ title: `Author "${author.name}" created`, variant: "success" });
    },
    onError: (error) =>
      toast({
        title: "Couldn't create the author",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      }),
  });
}
