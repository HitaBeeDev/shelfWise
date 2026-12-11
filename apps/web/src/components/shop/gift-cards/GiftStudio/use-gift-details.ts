"use client";

import { useState } from "react";

import { detailsSchema, STAGE_FIELDS } from "./gift-studio.constants";
import type { Details, Errors } from "./GiftStudio.types";

export function useGiftDetails(initial: Details, fieldId: (key: keyof Details) => string) {
  const [details, setDetails] = useState<Details>(initial);
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof Details>(key: K, value: Details[K]) => {
    setDetails((x) => ({ ...x, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  const check = (keys: (keyof Details)[]) => {
    const parsed = detailsSchema.safeParse({ ...details, message: details.message || undefined });
    const found: Errors = {};
    if (!parsed.success)
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Details;
        if (keys.includes(key)) found[key] ??= issue.message;
      }
    setErrors(found);
    const first = keys.find((k) => found[k]);
    if (first) document.getElementById(fieldId(first))?.focus();
    return !first;
  };

  const checkAll = () => check([...STAGE_FIELDS[1], ...STAGE_FIELDS[2], ...STAGE_FIELDS[3]]);

  return { details, setDetails, errors, setErrors, set, check, checkAll };
}
