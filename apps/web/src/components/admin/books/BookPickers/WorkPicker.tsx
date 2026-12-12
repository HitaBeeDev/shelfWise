"use client";

import { useId } from "react";
import { useFormContext, useFormState, useWatch } from "react-hook-form";

import type { BookFormValues, WorkChoice } from "@/lib/book-form/book-form.types";
import { cn } from "@/lib/utils";

import { ChoiceOption } from "../ChoiceOption";
import { legend } from "./BookPickers.constants";
import { ExistingWorkField } from "./ExistingWorkField";
import { FieldError } from "./FieldError";
import { useWorkOptions } from "./use-work-options";

/** A work groups the editions of one book, so the shop can show "Other formats". */
export function WorkPicker({ currentWorkId }: { currentWorkId?: string }) {
  const { control, setValue } = useFormContext<BookFormValues>();
  const work = useWatch({ control, name: "work" });
  const { errors, isSubmitted } = useFormState({ control, name: "work" });
  const error = errors.work?.message;
  const setWork = (next: WorkChoice) =>
    setValue("work", next, { shouldDirty: true, shouldValidate: isSubmitted });
  const id = useId();
  const errorId = `${id}-error`;
  const name = `${id}-mode`;
  const search = useWorkOptions(work.mode === "existing", currentWorkId);

  return (
    <fieldset className="grid gap-2" aria-describedby={error ? errorId : undefined}>
      <legend className={cn(legend, "mb-1.5")}>Work</legend>
      <p className="-mt-1 text-xs text-ink-muted">
        A work groups the editions of one book, so the shop can show “Other formats”.
      </p>
      {currentWorkId && (
        <ChoiceOption
          name={name}
          checked={work.mode === "keep"}
          label="Keep its current work"
          hint="Stays grouped with its other editions."
          onChoose={() => setWork({ mode: "keep", id: currentWorkId })}
        />
      )}
      <ChoiceOption
        name={name}
        checked={work.mode === "new"}
        label="A new work"
        hint="This is the first edition of this book in the shop."
        onChoose={() => setWork({ mode: "new", title: "" })}
      />
      <ChoiceOption
        name={name}
        checked={work.mode === "existing"}
        label="Another edition of a book in the shop"
        hint="E.g. the hardcover of a paperback we already sell."
        onChoose={() => setWork({ mode: "existing", label: "" })}
      />
      {work.mode === "new" && (
        <div className="grid gap-1.5 pl-8">
          <label htmlFor={`${id}-title`} className="text-xs text-ink-muted">
            Work title (leave empty to use the book title)
          </label>
          <input
            id={`${id}-title`}
            value={work.title}
            onChange={(e) => setWork({ mode: "new", title: e.target.value })}
            className="h-9 w-full rounded-sm border border-line-strong bg-surface px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none pointer-coarse:text-base"
          />
        </div>
      )}
      {work.mode === "existing" && (
        <div className="grid gap-1.5 pl-8">
          <ExistingWorkField
            id={id}
            work={work}
            search={search}
            error={error}
            errorId={errorId}
            onChange={setWork}
          />
        </div>
      )}
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}
