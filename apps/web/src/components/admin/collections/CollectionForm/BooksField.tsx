"use client";

import { COLLECTION_MAX_BOOKS, type CollectionFormValues } from "@shelfwise/shared";
import { useId } from "react";
import { useFieldArray, useFormContext, useFormState } from "react-hook-form";

import { Combobox } from "../../books/Combobox";
import { CollectionBookRow } from "./CollectionBookRow";
import type { BookInfo } from "./CollectionForm.types";
import { useBookSearch } from "./use-book-search";

export function BooksField({
  info,
  onAdd,
}: {
  info: Map<string, BookInfo>;
  onAdd: (book: BookInfo) => void;
}) {
  const { control, register } = useFormContext<CollectionFormValues>();
  const { fields, append, remove, move } = useFieldArray({ control, name: "books" });
  const { errors } = useFormState({ control, name: "books" });
  const booksError = errors.books?.message ?? errors.books?.root?.message;
  const id = useId();
  const search = useBookSearch(new Set(fields.map((f) => f.productId)));
  const full = fields.length >= COLLECTION_MAX_BOOKS;

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1.5 text-sm font-medium text-ink">
        Books <span className="font-normal text-ink-muted">({fields.length})</span>
      </legend>
      {fields.length > 0 && (
        <ol className="grid gap-2">
          {fields.map((field, i) => (
            <CollectionBookRow
              key={field.id}
              position={i}
              last={i === fields.length - 1}
              book={info.get(field.productId)}
              note={register(`books.${i}.note`)}
              onMove={(to) => move(i, to)}
              onRemove={() => remove(i)}
            />
          ))}
        </ol>
      )}
      {booksError && <p className="text-xs text-danger">{booksError}</p>}
      <div className="grid gap-1.5">
        <label htmlFor={id} className="text-xs text-ink-muted">
          {full
            ? `That's the most a collection can hold (${COLLECTION_MAX_BOOKS}).`
            : "Add a book: search by title, author or ISBN"}
        </label>
        {!full && (
          <Combobox
            id={id}
            value={search.text}
            onValueChange={search.setText}
            options={search.options}
            loading={search.loading}
            emptyText="No book matches. Already in the list, or not in the catalog."
            onSelect={(option) => {
              const book = search.find(option.id);
              if (!book) return;
              onAdd(book);
              append({ productId: book.id, note: "" });
              search.setText("");
            }}
          />
        )}
      </div>
    </fieldset>
  );
}
