"use client";

import { supportInputSchema, type SupportTopic } from "@shelfwise/shared";
import { useState } from "react";

import { FOCUS_ORDER } from "./contact-form.constants";
import type { FieldErrors, Values } from "./ContactForm.types";

export function useContactValues(formId: string, orderNumber?: string, topic?: SupportTopic) {
  const [values, setValues] = useState<Values>({
    topic: topic ?? (orderNumber ? "ORDER_QUESTION" : "OTHER"),
    orderNumber: orderNumber ?? "",
    email: "",
    name: "",
    message: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  const set = (key: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  /** Checked here first, so each field says what's wrong. */
  const validate = (body: unknown) => {
    const parsed = supportInputSchema.safeParse(body);
    if (parsed.success) return true;
    const found: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof Values;
      if (key in values) found[key] ??= issue.message;
    }
    setErrors(found);
    const first = FOCUS_ORDER.find((k) => found[k]);
    if (first) document.getElementById(`${formId}-${first}`)?.focus();
    return false;
  };

  const clearMessage = () => {
    setValues((v) => ({ ...v, message: "" }));
    setErrors({});
  };

  return { values, errors, set, validate, clearMessage };
}
