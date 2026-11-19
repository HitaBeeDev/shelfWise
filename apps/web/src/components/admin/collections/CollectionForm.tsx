"use client";

import {
  type AdminCollection,
  COLLECTION_MAX_BOOKS,
  COLLECTION_NOTE_MAX_LENGTH,
  type CollectionFormValues,
  collectionInputSchema,
  type ProductSummary,
  slugify,
} from "@shelfwise/shared";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useFieldArray, useFormContext, useFormState } from "react-hook-form";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { useZodForm } from "@/lib/forms";
import { adminKeys } from "@/lib/query-keys";
import { FORMAT_LABEL, routes } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";

import { Combobox, type ComboboxOption } from "../books/Combobox";
import { COLLECTION_KIND_ADMIN } from "./collection-admin";

/** What a book row shows; the form itself only holds ids and notes. */
type BookInfo = Pick<ProductSummary, "id" | "title" | "authorNames" | "format" | "stock"> & {
  isActive: boolean;
};

const EMPTY: CollectionFormValues = {
  kind: "STAFF_PICKS",
  title: "",
  slug: "",
  description: "",
  startsOn: "",
  endsOn: "",
  books: [],
};

function toValues(c: AdminCollection): CollectionFormValues {
  return {
    kind: c.kind,
    title: c.title,
    slug: c.slug,
    description: c.description ?? "",
    startsOn: c.startsOn ?? "",
    endsOn: c.endsOn ?? "",
    books: c.books.map((b) => ({ productId: b.book.id, note: b.note ?? "" })),
  };
}

const smallButton =
  "rounded-xs px-1.5 py-0.5 text-xs text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40";

/** The ordered book list with a search box to add more. */
function BooksField({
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
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);

  const search = useQuery({
    queryKey: adminKeys.books({ q, limit: 10 }),
    queryFn: ({ signal }) =>
      endpoint("admin.books.list", { query: { q, limit: 10, active: "all" }, signal }),
    enabled: q.length > 0,
    placeholderData: keepPreviousData,
  });
  const chosen = new Set(fields.map((f) => f.productId));
  const options: ComboboxOption[] = (q === text.trim() ? (search.data?.items ?? []) : [])
    .filter((b) => !chosen.has(b.id))
    .map((b) => ({
      id: b.id,
      text: b.title,
      label: <span className="font-medium">{b.title}</span>,
      hint: `${b.authorNames} · ${FORMAT_LABEL[b.format]} · ${b.isbn}${b.isActive ? "" : " · not in the shop"}`,
    }));

  const full = fields.length >= COLLECTION_MAX_BOOKS;

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1.5 text-sm font-medium text-ink">
        Books <span className="font-normal text-ink-muted">({fields.length})</span>
      </legend>
      {fields.length > 0 && (
        <ol className="grid gap-2">
          {fields.map((field, i) => {
            const book = info.get(field.productId);
            return (
              <li
                key={field.id}
                className="grid gap-2 rounded-sm border border-line bg-surface p-3 sm:grid-cols-[1.5rem_1fr_1fr_auto] sm:items-center"
              >
                <span className="text-xs text-ink-muted tabular-nums">{i + 1}.</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">
                    {book?.title ?? "Unknown book"}
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                    {book && `${book.authorNames} · ${FORMAT_LABEL[book.format]}`}
                    {book && !book.isActive && <Badge variant="warning">Not in the shop</Badge>}
                    {book?.isActive && book.stock === 0 && (
                      <Badge variant="outline">Sold out</Badge>
                    )}
                  </span>
                </span>
                <Input
                  aria-label={`Why ${book?.title ?? "this book"} (optional)`}
                  placeholder="Why this one? (optional)"
                  maxLength={COLLECTION_NOTE_MAX_LENGTH}
                  {...register(`books.${i}.note`)}
                />
                <span className="flex gap-1">
                  <button
                    type="button"
                    className={smallButton}
                    disabled={i === 0}
                    onClick={() => move(i, i - 1)}
                    aria-label={`Move ${book?.title ?? "book"} up`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={smallButton}
                    disabled={i === fields.length - 1}
                    onClick={() => move(i, i + 1)}
                    aria-label={`Move ${book?.title ?? "book"} down`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={smallButton}
                    onClick={() => remove(i)}
                    aria-label={`Remove ${book?.title ?? "book"}`}
                  >
                    Remove
                  </button>
                </span>
              </li>
            );
          })}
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
            value={text}
            onValueChange={setText}
            options={options}
            loading={search.isFetching}
            emptyText="No book matches. Already in the list, or not in the catalog."
            onSelect={(option) => {
              const book = search.data?.items.find((b) => b.id === option.id);
              if (!book) return;
              onAdd(book);
              append({ productId: book.id, note: "" });
              setText("");
            }}
          />
        )}
      </div>
    </fieldset>
  );
}

function DeleteCollection({ collection }: { collection: AdminCollection }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const remove = useMutation({
    mutationFn: () => endpoint("admin.collections.delete", { params: { id: collection.id } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.collections() });
      toast({ title: "Collection deleted", description: collection.title, variant: "success" });
      router.push(routes.admin.collections());
    },
    onError: (error) =>
      toast({
        title: "Couldn't delete it",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      }),
  });
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Delete collection
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Delete this collection?"
        description={`“${collection.title}” leaves the homepage and its page stops working. The books stay in the shop.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep it
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
              Delete
            </Button>
          </>
        }
      />
    </>
  );
}

/** ★ Create or edit a curated collection (CHECKLIST 25.2). */
export function CollectionForm({ collection }: { collection?: AdminCollection }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const form = useZodForm(collectionInputSchema, {
    defaultValues: collection ? toValues(collection) : EMPTY,
  });
  const [info, setInfo] = useState(
    () =>
      new Map<string, BookInfo>(
        (collection?.books ?? []).map(({ book }) => [book.id, book] as const),
      ),
  );
  // A new collection's address follows its title until someone edits it by hand.
  const [slugTouched, setSlugTouched] = useState(Boolean(collection));

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        const saved = collection
          ? await endpoint("admin.collections.update", {
              params: { id: collection.id },
              body: values,
            })
          : await endpoint("admin.collections.create", { body: values });
        queryClient.setQueryData(adminKeys.collection(saved.id), saved);
        void queryClient.invalidateQueries({ queryKey: adminKeys.collections(), exact: true });
        toast({
          title: collection ? "Collection saved" : "Collection created",
          description: saved.live ? "It's on the homepage." : "It isn't on the homepage today.",
          variant: "success",
        });
        if (!collection) router.push(routes.admin.collection(saved.id));
      }}
      className="grid max-w-3xl gap-6"
      aria-label={collection ? "Edit collection" : "New collection"}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="title" label="Title" required>
          {(field) => (
            <Input
              {...field}
              onChange={(e) => {
                void field.onChange(e);
                if (!slugTouched) {
                  form.setValue("slug", slugify(e.target.value).slice(0, 80), {
                    shouldValidate: form.formState.isSubmitted,
                  });
                }
              }}
            />
          )}
        </FormField>
        <FormField name="kind" label="Kind" hint="Where it sits on the homepage.">
          {(field) => (
            <Select {...field}>
              {Object.entries(COLLECTION_KIND_ADMIN).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField
          name="slug"
          label="Address"
          required
          hint="/collections/… Lowercase letters, digits and hyphens. Changing it breaks old links."
        >
          {(field) => (
            <Input
              spellCheck={false}
              {...field}
              onChange={(e) => {
                setSlugTouched(true);
                void field.onChange(e);
              }}
            />
          )}
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField name="startsOn" label="Shows from" hint="Empty: right away.">
            {(field) => <Input type="date" {...field} />}
          </FormField>
          <FormField name="endsOn" label="Until" hint="Empty: no end." deps={["startsOn"]}>
            {(field) => <Input type="date" {...field} />}
          </FormField>
        </div>
        <FormField
          name="description"
          label="Description"
          hint="One or two sentences under the title. Up to 300 characters."
          className="sm:col-span-2"
        >
          {(field) => <Textarea rows={2} {...field} />}
        </FormField>
      </div>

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
