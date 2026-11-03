"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/Button";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { type BookFormValues, fillFromLookup, isbnField, listFields } from "@/lib/book-form";

type Result =
  | { kind: "filled"; message: string; missingAuthors: string[] }
  | { kind: "error"; message: string };

/** Finds each name among the shop's authors (exact name, any case). */
async function matchAuthors(names: string[]) {
  const matched: { authorId: string; name: string; role: "AUTHOR" }[] = [];
  const missing: string[] = [];
  for (const name of names) {
    const { items } = await endpoint("admin.authors.search", { query: { q: name } });
    const hit = items.find((a) => a.name.toLowerCase() === name.trim().toLowerCase());
    if (hit) matched.push({ authorId: hit.id, name: hit.name, role: "AUTHOR" });
    else missing.push(name);
  }
  return { matched, missing };
}

/**
 * "Fill from ISBN": looks the edition up in Open Library (through our API) and fills the
 * fields that are still empty. Never overwrites what the admin already typed.
 */
export function FillFromIsbn() {
  const { getValues, setValue, setError, clearErrors, setFocus } = useFormContext<BookFormValues>();
  const [result, setResult] = useState<Result | null>(null);

  const lookup = useMutation({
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
        setValue(field as keyof typeof patch, value as never, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
      if (authors?.matched.length) {
        setValue("authors", authors.matched, { shouldDirty: true, shouldValidate: true });
      }

      const parts = [
        filled.length ? `Filled ${listFields(filled)}` : null,
        authors?.matched.length ? `added ${authors.matched.map((a) => a.name).join(", ")}` : null,
      ].filter(Boolean);
      const message = parts.length
        ? `${parts.join(" and ")} from Open Library.`
        : "Open Library had nothing for the empty fields.";
      setResult({
        kind: "filled",
        message: kept.length ? `${message} Kept your ${listFields(kept)}.` : message,
        missingAuthors: authors?.missing ?? [],
      });
    },
    onError: (error) =>
      setResult({
        kind: "error",
        message:
          error instanceof ApiError && error.statusCode === 404
            ? "Open Library has no edition with this ISBN. Fill the form in by hand."
            : error instanceof ApiError
              ? error.message
              : "The lookup failed. Please try again.",
      }),
  });

  const createAuthor = useMutation({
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

  const run = () => {
    const isbn = isbnField.safeParse(getValues("isbn"));
    if (!isbn.success) {
      setError("isbn", { type: "manual", message: isbn.error.issues[0]?.message });
      setFocus("isbn");
      setResult(null);
      return;
    }
    clearErrors("isbn");
    setResult(null);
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
            {result.missingAuthors.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-ink-muted">Not in the shop yet:</span>
                {result.missingAuthors.map((name) => (
                  <Button
                    key={name}
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={createAuthor.isPending && createAuthor.variables === name}
                    disabled={createAuthor.isPending}
                    onClick={() => createAuthor.mutate(name)}
                  >
                    Create “{name}”
                  </Button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
