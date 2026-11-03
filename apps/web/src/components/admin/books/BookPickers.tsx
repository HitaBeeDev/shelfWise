"use client";

import { type AuthorRole, authorRoleSchema } from "@shelfwise/shared";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useFieldArray, useFormContext, useFormState, useWatch } from "react-hook-form";

import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import type { BookFormValues, WorkChoice } from "@/lib/book-form";
import { adminKeys } from "@/lib/query-keys";
import { FORMAT_LABEL } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";
import { cn } from "@/lib/utils";

import { Combobox, type ComboboxOption } from "./Combobox";

const ROLE_LABEL: Record<AuthorRole, string> = {
  AUTHOR: "Author",
  TRANSLATOR: "Translator",
  EDITOR: "Editor",
};

const legend = "text-sm font-medium text-ink";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs font-medium text-danger">
      {message}
    </p>
  );
}

const CREATE = "__create__";

/** Credits in order: search to add, "Create …" when the author is new, role per credit. */
export function AuthorPicker() {
  const { control } = useFormContext<BookFormValues>();
  const { fields, append, remove, move, update } = useFieldArray({ control, name: "authors" });
  const { errors } = useFormState({ control, name: "authors" });
  const toast = useToast();
  const id = useId();
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);

  const search = useQuery({
    queryKey: [...adminKeys.all, "author-search", q],
    queryFn: ({ signal }) => endpoint("admin.authors.search", { query: { q }, signal }),
    enabled: q.length > 0,
    placeholderData: keepPreviousData,
  });

  const create = useMutation({
    mutationFn: (name: string) => endpoint("admin.authors.create", { body: { name, bio: null } }),
    onSuccess: (author) => {
      append({ authorId: author.id, name: author.name, role: "AUTHOR" });
      setText("");
      toast({ title: `Author "${author.name}" created`, variant: "success" });
    },
    onError: (error) =>
      toast({
        title: "Couldn't create the author",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      }),
  });

  const chosen = new Set(fields.map((f) => f.authorId));
  const typed = text.trim();
  const results = (q === typed ? search.data?.items : undefined) ?? [];
  const exact = results.some((a) => a.name.toLowerCase() === typed.toLowerCase());
  const options: ComboboxOption[] = [
    ...results
      .filter((a) => !chosen.has(a.id))
      .map((a) => ({ id: a.id, label: a.name, text: a.name })),
    ...(typed && !exact
      ? [
          {
            id: CREATE,
            text: `Create author ${typed}`,
            label: (
              <span>
                Create author <strong className="font-medium">“{typed}”</strong>
              </span>
            ),
          },
        ]
      : []),
  ];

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
            <li
              key={field.id}
              className="flex flex-wrap items-center gap-2 rounded-sm border border-line bg-surface px-3 py-2 text-sm"
            >
              <span className="min-w-0 flex-1 truncate font-medium">{field.name}</span>
              <label className="sr-only" htmlFor={`${id}-role-${i}`}>
                Role of {field.name}
              </label>
              <select
                id={`${id}-role-${i}`}
                value={field.role}
                onChange={(e) => update(i, { ...field, role: e.target.value as AuthorRole })}
                className="h-8 rounded-sm border border-line-strong bg-surface px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              >
                {authorRoleSchema.options.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
              <IconButton
                label={`Move ${field.name} up`}
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
                path="M8 12V4M4 8l4-4 4 4"
              />
              <IconButton
                label={`Remove ${field.name}`}
                onClick={() => remove(i)}
                path="M4 4l8 8M12 4l-8 8"
              />
            </li>
          ))}
        </ol>
      )}

      <label htmlFor={`${id}-search`} className="sr-only">
        Add an author
      </label>
      <Combobox
        id={`${id}-search`}
        value={text}
        onValueChange={setText}
        options={options}
        loading={search.isFetching || create.isPending}
        placeholder={fields.length ? "Add another author…" : "Search authors…"}
        invalid={Boolean(message)}
        describedBy={message ? errorId : undefined}
        onSelect={(option) => {
          if (option.id === CREATE) {
            create.mutate(typed);
            return;
          }
          append({ authorId: option.id, name: option.text, role: "AUTHOR" });
          setText("");
        }}
      />
      <p className="text-xs text-ink-muted">The first author is shown first on the book.</p>
      <FieldError id={errorId} message={message} />
    </fieldset>
  );
}

function IconButton({
  label,
  path,
  onClick,
  disabled,
}: {
  label: string;
  path: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-8 place-items-center rounded-sm text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40"
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
        <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </button>
  );
}

/**
 * Which work this edition belongs to: its current work (editing), a new work, or the
 * work of a book already in the shop (e.g. the hardcover of an existing paperback).
 */
export function WorkPicker({ currentWorkId }: { currentWorkId?: string }) {
  const { control, setValue } = useFormContext<BookFormValues>();
  const work = useWatch({ control, name: "work" });
  const { errors, isSubmitted } = useFormState({ control, name: "work" });
  const error = errors.work?.message;
  const setWork = (next: WorkChoice) =>
    setValue("work", next, { shouldDirty: true, shouldValidate: isSubmitted });
  const id = useId();
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), 250);

  const search = useQuery({
    queryKey: adminKeys.books({ q, limit: 10 }),
    queryFn: ({ signal }) =>
      endpoint("admin.books.list", { query: { q, limit: 10, active: "all" }, signal }),
    enabled: work.mode === "existing" && q.length > 0,
    placeholderData: keepPreviousData,
  });

  // One option per work: editions of the same work would otherwise repeat.
  const seen = new Set<string>();
  const options: ComboboxOption[] = (q === text.trim() ? (search.data?.items ?? []) : [])
    .filter((b) => b.workId !== currentWorkId && !seen.has(b.workId) && seen.add(b.workId))
    .map((b) => ({
      id: b.workId,
      text: `${b.title} by ${b.authorNames}`,
      label: <span className="font-medium">{b.title}</span>,
      hint: `${b.authorNames} · ${FORMAT_LABEL[b.format]} · ${b.isbn}`,
    }));

  const errorId = `${id}-error`;
  const choice = (mode: "keep" | "new" | "existing", label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-sm px-2 py-1.5 text-sm hover:bg-surface-sunken has-focus-visible:outline-2 has-focus-visible:outline-ring">
      <input
        type="radio"
        name={`${id}-mode`}
        checked={work.mode === mode}
        onChange={() =>
          setWork(
            mode === "keep"
              ? { mode, id: currentWorkId! }
              : mode === "new"
                ? { mode, title: "" }
                : { mode, label: "" },
          )
        }
        className="mt-0.5 size-3.5 accent-accent"
      />
      <span className="grid">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-xs text-ink-muted">{hint}</span>
      </span>
    </label>
  );

  return (
    <fieldset className="grid gap-2" aria-describedby={error ? errorId : undefined}>
      <legend className={cn(legend, "mb-1.5")}>Work</legend>
      <p className="-mt-1 text-xs text-ink-muted">
        A work groups the editions of one book, so the shop can show “Other formats”.
      </p>
      {currentWorkId &&
        choice("keep", "Keep its current work", "Stays grouped with its other editions.")}
      {choice("new", "A new work", "This is the first edition of this book in the shop.")}
      {choice(
        "existing",
        "Another edition of a book in the shop",
        "E.g. the hardcover of a paperback we already sell.",
      )}

      {work.mode === "new" && (
        <div className="grid gap-1.5 pl-8">
          <label htmlFor={`${id}-title`} className="text-xs text-ink-muted">
            Work title (leave empty to use the book title)
          </label>
          <input
            id={`${id}-title`}
            value={work.title}
            onChange={(e) => setWork({ mode: "new", title: e.target.value })}
            className="h-9 w-full rounded-sm border border-line-strong bg-surface px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none"
          />
        </div>
      )}

      {work.mode === "existing" && (
        <div className="grid gap-1.5 pl-8">
          {work.id ? (
            <p className="flex items-center justify-between gap-3 rounded-sm border border-line bg-surface px-3 py-2 text-sm">
              <span className="min-w-0 truncate">
                Edition of <strong className="font-medium">{work.label}</strong>
              </span>
              <button
                type="button"
                onClick={() => setWork({ mode: "existing", label: "" })}
                className="shrink-0 text-accent underline-offset-4 hover:underline"
              >
                Change
              </button>
            </p>
          ) : (
            <>
              <label htmlFor={`${id}-book`} className="text-xs text-ink-muted">
                Find the book by title, author or ISBN
              </label>
              <Combobox
                id={`${id}-book`}
                value={text}
                onValueChange={setText}
                options={options}
                loading={search.isFetching}
                placeholder="Search books…"
                invalid={Boolean(error)}
                describedBy={error ? errorId : undefined}
                onSelect={(option) => {
                  setWork({ mode: "existing", id: option.id, label: option.text });
                  setText("");
                }}
              />
            </>
          )}
        </div>
      )}
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}
