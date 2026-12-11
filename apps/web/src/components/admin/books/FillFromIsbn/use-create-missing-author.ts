"use client";

import { useMutation } from "@tanstack/react-query";
import type { Dispatch, SetStateAction } from "react";
import { useFormContext } from "react-hook-form";

import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import type { BookFormValues } from "@/lib/book-form/book-form.types";

import type { Result } from "./fill-from-isbn.types";

/** Creates an author Open Library named but the shop doesn't have yet, and adds them. */
export function useCreateMissingAuthor(setResult: Dispatch<SetStateAction<Result | null>>) {
  const { getValues, setValue } = useFormContext<BookFormValues>();
  return useMutation({
    mutationFn: (name: string) => endpoint("admin.authors.create", { body: { name, bio: null } }),
    onSuccess: (author) => {
      setValue(
        "authors",
        [...getValues("authors"), { authorId: author.id, name: author.name, role: "AUTHOR" }],
        { shouldDirty: true, shouldValidate: true },
      );
      setResult((r) =>
        r?.kind === "filled"
          ? { ...r, missingAuthors: r.missingAuthors.filter((n) => n !== author.name) }
          : r,
      );
    },
    onError: (error) =>
      setResult({
        kind: "error",
        message: error instanceof ApiError ? error.message : "Couldn't create the author.",
      }),
  });
}
