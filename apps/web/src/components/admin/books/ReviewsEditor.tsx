"use client";

import { useFieldArray, useFormContext } from "react-hook-form";

import { FormField } from "@/components/form/FormField";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { BookFormValues } from "@/lib/book-form";

const MAX_REVIEWS = 6;

/**
 * ★ Review quotes for the book page's "From the press" (CHECKLIST 25.1). Only quotes the
 * shop may use: a short passage, the source named, a link to the full review if there
 * is one. Empty by default; the book page shows nothing until one is added.
 */
export function ReviewsEditor() {
  const { control } = useFormContext<BookFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "editorialReviews" });
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1 text-sm font-medium text-ink">From the press</legend>
      {fields.length === 0 && (
        <p className="text-sm text-ink-muted">
          No review quotes. Add short ones you may use, with where they’re from.
        </p>
      )}
      {fields.map((field, i) => (
        <div
          key={field.id}
          role="group"
          aria-label={`Review ${i + 1}`}
          className="grid gap-4 rounded-sm border border-line bg-surface p-4"
        >
          <FormField name={`editorialReviews.${i}.quote`} label={`Quote ${i + 1}`} required>
            {(f) => <Textarea {...f} rows={3} maxLength={400} />}
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField name={`editorialReviews.${i}.source`} label="Source" required>
              {(f) => <Input {...f} placeholder="Die Zeit" />}
            </FormField>
            <FormField
              name={`editorialReviews.${i}.url`}
              label="Link to the review"
              hint="Optional."
            >
              {(f) => <Input {...f} type="url" inputMode="url" placeholder="https://" />}
            </FormField>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="justify-self-start"
            onClick={() => remove(i)}
          >
            Remove quote {i + 1}
          </Button>
        </div>
      ))}
      {fields.length < MAX_REVIEWS && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="justify-self-start"
          onClick={() => append({ quote: "", source: "", url: "" }, { shouldFocus: true })}
        >
          Add a review quote
        </Button>
      )}
    </fieldset>
  );
}
