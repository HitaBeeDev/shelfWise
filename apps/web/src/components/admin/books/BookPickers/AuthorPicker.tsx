"use client";

import { useId } from "react";
import { useFieldArray, useFormContext, useFormState } from "react-hook-form";

import type { BookFormValues } from "@/lib/book-form/book-form.types";
import { cn } from "@/lib/utils";

import { Combobox } from "../Combobox";
import { AuthorRow } from "./AuthorRow";
import { CREATE, legend } from "./BookPickers.constants";
import { FieldError } from "./FieldError";
import { useAuthorOptions } from "./use-author-options";
import { useCreateAuthor } from "./use-create-author";

export function AuthorPicker() {
  const { control } = useFormContext<BookFormValues>();
  const { fields, append, remove, move, update } = useFieldArray({ control, name: "authors" });
  const { errors } = useFormState({ control, name: "authors" });
  const id = useId();
  const search = useAuthorOptions(new Set(fields.map((f) => f.authorId)));
  const create = useCreateAuthor((author) => {
    append({ authorId: author.id, name: author.name, role: "AUTHOR" });
    search.setText("");
  });
  const message = (errors.authors as { message?: string } | undefined)?.message;
  const errorId = `${id}-error`;

  return (
    <fieldset className="grid gap-2" aria-describedby={message ? errorId : undefined}>
      <legend className={cn(legend, "mb-1.5")}>
        Authors
        <span aria-hidden className="ml-0.5 text-danger">
          *
        </span>
      </legend>
      {fields.length > 0 && (
        <ol className="grid gap-2">
          {fields.map((field, i) => (
            <AuthorRow
              key={field.id}
              author={field}
              roleId={`${id}-role-${i}`}
              first={i === 0}
              onRole={(role) => update(i, { ...field, role })}
              onMoveUp={() => move(i, i - 1)}
              onRemove={() => remove(i)}
            />
          ))}
        </ol>
      )}
      <label htmlFor={`${id}-search`} className="sr-only">
        Add an author
      </label>
      <Combobox
        id={`${id}-search`}
        value={search.text}
        onValueChange={search.setText}
        options={search.options}
        loading={search.searching || create.isPending}
        placeholder={fields.length ? "Add another author…" : "Search authors…"}
        invalid={Boolean(message)}
        describedBy={message ? errorId : undefined}
        onSelect={(option) => {
          if (option.id === CREATE) return create.mutate(search.typed);
          append({ authorId: option.id, name: option.text, role: "AUTHOR" });
          search.setText("");
        }}
      />
      <p className="text-xs text-ink-muted">The first author is shown first on the book.</p>
      <FieldError id={errorId} message={message} />
    </fieldset>
  );
}
