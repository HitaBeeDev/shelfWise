"use client";

import "@/lib/zod-messages";

import { zodResolver } from "@hookform/resolvers/zod";
import { type FieldValues, useForm, type UseFormProps, type UseFormReturn } from "react-hook-form";
import type { z } from "zod";

/**
 * `useForm` wired to a schema from `@shelfwise/shared`, so the browser runs the exact
 * validation the API runs. Validates on blur first, then on every change once a field
 * has been touched (errors don't appear while the user is still typing).
 */
export function useZodForm<TInput extends FieldValues, TOutput>(
  schema: z.ZodType<TOutput, TInput>,
  options: Omit<UseFormProps<TInput, unknown, TOutput>, "resolver"> = {},
): UseFormReturn<TInput, unknown, TOutput> {
  return useForm<TInput, unknown, TOutput>({
    mode: "onTouched",
    ...options,
    resolver: zodResolver(schema),
  });
}
