"use client";

import type { ComponentProps } from "react";
import { type FieldValues, FormProvider, type UseFormReturn } from "react-hook-form";

import { applyServerErrors } from "@/lib/forms";

interface FormProps<TInput extends FieldValues, TOutput> extends Omit<
  ComponentProps<"form">,
  "onSubmit"
> {
  form: UseFormReturn<TInput, unknown, TOutput>;
  /** Receives the parsed (Zod output) values. Throw an `ApiError` to show server errors. */
  onSubmit: (values: TOutput) => Promise<void> | void;
}

/**
 * `<form>` + `FormProvider`. Client validation runs first; if `onSubmit` throws, the API
 * error is mapped back onto the fields (or shown above the submit button). `noValidate`
 * turns off the browser's own bubbles so there's one consistent error style.
 */
export function Form<TInput extends FieldValues, TOutput>({
  form,
  onSubmit,
  children,
  ...props
}: FormProps<TInput, TOutput>) {
  const submit = form.handleSubmit(async (values) => {
    form.clearErrors("root");
    try {
      await onSubmit(values);
    } catch (error) {
      applyServerErrors(error, form.setError, collectPaths(form.getValues()));
    }
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-busy={form.formState.isSubmitting}
        onSubmit={(event) => void submit(event)}
        {...props}
      >
        {children}
      </form>
    </FormProvider>
  );
}

/**
 * Every path in the form values (`["email", "address", "address.city"]`). Built from the
 * current values, so give every form `defaultValues`: a field missing from them can't
 * receive a server error, and that error is shown at form level instead.
 */
function collectPaths(values: unknown, prefix = ""): string[] {
  if (values === null || typeof values !== "object" || Array.isArray(values)) return [];
  return Object.entries(values).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return [path, ...collectPaths(value, path)];
  });
}
