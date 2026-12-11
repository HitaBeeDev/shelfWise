"use client";

import { useMutation } from "@tanstack/react-query";
import { useFormContext } from "react-hook-form";

import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import type { BookFormValues } from "@/lib/book-form/book-form.types";
import { fillFromLookup } from "@/lib/book-form/fill-from-lookup";

import type { Result } from "./fill-from-isbn.types";
import { lookupMessage } from "./lookup-message";
import { matchAuthors } from "./match-authors";

/** Never overwrites what the admin already typed. */
export function useIsbnLookup(onResult: (result: Result) => void) {
  const { getValues, setValue } = useFormContext<BookFormValues>();
  const touch = { shouldDirty: true, shouldValidate: true };
  return useMutation({
    mutationFn: async (isbn: string) => {
      const found = await endpoint("admin.isbnLookup", { params: { isbn } });
      const authors =
        getValues("authors").length === 0 && found.authorNames.length > 0
          ? await matchAuthors(found.authorNames)
          : null;
      return { found, authors };
    },
    onSuccess: ({ found, authors }) => {
      const { patch, filled, kept } = fillFromLookup(getValues(), found);
      for (const [field, value] of Object.entries(patch)) {
        setValue(field as keyof typeof patch, value as never, touch);
      }
      const matched = authors?.matched ?? [];
      if (matched.length) setValue("authors", matched, touch);
      onResult({
        kind: "filled",
        message: lookupMessage(
          filled,
          kept,
          matched.map((a) => a.name),
        ),
        missingAuthors: authors?.missing ?? [],
      });
    },
    onError: (error) =>
      onResult({
        kind: "error",
        message:
          error instanceof ApiError && error.statusCode === 404
            ? "Open Library has no edition with this ISBN. Fill the form in by hand."
            : error instanceof ApiError
              ? error.message
              : "The lookup failed. Please try again.",
      }),
  });
}
