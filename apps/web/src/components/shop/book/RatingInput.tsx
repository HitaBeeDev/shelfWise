"use client";

import { useId } from "react";
import { useController } from "react-hook-form";

import { useLocalizeMessage, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

const LABELS = ["rating.1", "rating.2", "rating.3", "rating.4", "rating.5"] as const;

/**
 * 1–5 stars as a real radio group (arrow keys move, one tab stop), wired to React Hook
 * Form. Hovering previews; the chosen value stays filled.
 */
export function RatingInput({ name, legend }: { name: string; legend?: string }) {
  const { field, fieldState } = useController({ name });
  const t = useT();
  const localize = useLocalizeMessage();
  const id = useId();
  const value = typeof field.value === "number" ? field.value : 0;

  return (
    <fieldset
      className="grid gap-1.5"
      aria-invalid={Boolean(fieldState.error)}
      aria-describedby={fieldState.error ? `${id}-error` : undefined}
    >
      <legend className="mb-1 text-sm font-medium text-ink">
        {legend ?? t("rating.yours")}
        <span aria-hidden className="ml-0.5 text-danger">
          *
        </span>
      </legend>
      <div className="group/stars flex items-center gap-1">
        {LABELS.map((label, i) => {
          const stars = i + 1;
          return (
            <label key={label} className="peer cursor-pointer">
              <input
                type="radio"
                name={field.name}
                value={stars}
                checked={value === stars}
                onChange={() => field.onChange(stars)}
                onBlur={field.onBlur}
                className="peer sr-only"
              />
              <span className="sr-only">
                {t(stars === 1 ? "rating.stars.one" : "rating.stars.other", {
                  count: stars,
                  label: t(label),
                })}
              </span>
              <span
                aria-hidden
                className={cn(
                  "block text-2xl leading-none transition-colors peer-focus-visible:rounded-xs peer-focus-visible:outline-2 peer-focus-visible:outline-ring",
                  stars <= value ? "text-star" : "text-line-strong",
                )}
              >
                ★
              </span>
            </label>
          );
        })}
        <span className="ml-2 text-sm text-ink-muted">
          {value > 0 ? t(LABELS[value - 1]!) : ""}
        </span>
      </div>
      {fieldState.error?.message && (
        <p id={`${id}-error`} className="text-xs font-medium text-danger">
          {localize(fieldState.error.message)}
        </p>
      )}
    </fieldset>
  );
}
