"use client";

import type { AdminBook } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { z } from "zod";

import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import type { bookFormSchema } from "@/lib/book-form/book-form-schema";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { bookKeys } from "@/lib/query-keys/catalog-keys";
import { routes } from "@/lib/routes";

/** Creates or updates; an edit resets the form to what was saved, a new book opens its page. */
export function useSaveBook(book: AdminBook | undefined, reset: (book: AdminBook) => void) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  return async (input: z.output<typeof bookFormSchema>) => {
    const saved = book
      ? await endpoint("admin.books.update", { params: { id: book.id }, body: input })
      : await endpoint("admin.books.create", { body: input });
    queryClient.setQueryData(adminKeys.book(saved.id), saved);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.all }),
      queryClient.invalidateQueries({ queryKey: bookKeys.all }),
    ]);
    toast({
      title: book ? "Changes saved" : "Book created",
      description: saved.title,
      variant: "success",
    });
    if (book) reset(saved);
    else router.push(routes.admin.book(saved.id));
  };
}
