"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/Button";
import type { BookFormValues } from "@/lib/book-form/book-form.types";
import { isbnField } from "@/lib/book-form/isbn-field";

import type { Result } from "./fill-from-isbn.types";
import { MissingAuthors } from "./MissingAuthors";
import { useCreateMissingAuthor } from "./use-create-missing-author";
import { useIsbnLookup } from "./use-isbn-lookup";

export function FillFromIsbn() {
  const { getValues, setError, clearErrors, setFocus } = useFormContext<BookFormValues>();
  const [result, setResult] = useState<Result | null>(null);
  const lookup = useIsbnLookup(setResult);
  const createAuthor = useCreateMissingAuthor(setResult);

  const run = () => {
    const isbn = isbnField.safeParse(getValues("isbn"));
    setResult(null);
    if (!isbn.success) {
      setError("isbn", { type: "manual", message: isbn.error.issues[0]?.message });
      setFocus("isbn");
      return;
    }
    clearErrors("isbn");
    lookup.mutate(isbn.data);
  };

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        loading={lookup.isPending}
        onClick={run}
        className="justify-self-start"
      >
        Fill from ISBN
      </Button>
      <div aria-live="polite" className="grid gap-2">
        {result?.kind === "error" && <p className="text-sm text-danger">{result.message}</p>}
        {result?.kind === "filled" && (
          <>
            <p className="text-sm text-ink">{result.message}</p>
            <MissingAuthors
              names={result.missingAuthors}
              creating={createAuthor.isPending ? (createAuthor.variables ?? null) : null}
              busy={createAuthor.isPending}
              onCreate={(name) => createAuthor.mutate(name)}
            />
          </>
        )}
      </div>
    </div>
  );
}
