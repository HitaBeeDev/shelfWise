"use client";

import { type AdminCollection, collectionInputSchema } from "@shelfwise/shared";
import { useState } from "react";

import { Form } from "@/components/form/Form";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useZodForm } from "@/lib/forms/use-zod-form";

import { BooksField } from "./BooksField";
import { EMPTY } from "./collection-form.constants";
import { CollectionDetailsFields } from "./CollectionDetailsFields";
import type { BookInfo } from "./CollectionForm.types";
import { DeleteCollection } from "./DeleteCollection";
import { toValues } from "./to-values";
import { useSaveCollection } from "./use-save-collection";

export function CollectionForm({ collection }: { collection?: AdminCollection }) {
  const form = useZodForm(collectionInputSchema, {
    defaultValues: collection ? toValues(collection) : EMPTY,
  });
  const save = useSaveCollection(collection);
  const [info, setInfo] = useState(
    () =>
      new Map<string, BookInfo>(
        (collection?.books ?? []).map(({ book }) => [book.id, book] as const),
      ),
  );

  return (
    <Form
      form={form}
      onSubmit={save}
      className="grid max-w-3xl gap-6"
      aria-label={collection ? "Edit collection" : "New collection"}
    >
      <CollectionDetailsFields editing={Boolean(collection)} />
      <BooksField info={info} onAdd={(book) => setInfo((m) => new Map(m).set(book.id, book))} />
      <div className="grid gap-3">
        <FormRootError />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SubmitButton>{collection ? "Save collection" : "Create collection"}</SubmitButton>
          {collection && <DeleteCollection collection={collection} />}
        </div>
      </div>
    </Form>
  );
}
