"use client";

import type { WorkChoice } from "@/lib/book-form/book-form.types";

import { Combobox } from "../Combobox";
import type { useWorkOptions } from "./use-work-options";

interface ExistingWorkFieldProps {
  id: string;
  work: Extract<WorkChoice, { mode: "existing" }>;
  search: ReturnType<typeof useWorkOptions>;
  error: string | undefined;
  errorId: string;
  onChange: (work: WorkChoice) => void;
}

export function ExistingWorkField({
  id,
  work,
  search,
  error,
  errorId,
  onChange,
}: ExistingWorkFieldProps) {
  if (work.id) {
    return (
      <p className="flex items-center justify-between gap-3 rounded-sm border border-line bg-surface px-3 py-2 text-sm">
        <span className="min-w-0 truncate">
          Edition of <strong className="font-medium">{work.label}</strong>
        </span>
        <button
          type="button"
          onClick={() => onChange({ mode: "existing", label: "" })}
          className="shrink-0 text-accent underline-offset-4 hover:underline"
        >
          Change
        </button>
      </p>
    );
  }
  return (
    <>
      <label htmlFor={`${id}-book`} className="text-xs text-ink-muted">
        Find the book by title, author or ISBN
      </label>
      <Combobox
        id={`${id}-book`}
        value={search.text}
        onValueChange={search.setText}
        options={search.options}
        loading={search.searching}
        placeholder="Search books…"
        invalid={Boolean(error)}
        describedBy={error ? errorId : undefined}
        onSelect={(option) => {
          onChange({ mode: "existing", id: option.id, label: option.text });
          search.setText("");
        }}
      />
    </>
  );
}
