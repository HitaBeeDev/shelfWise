"use client";

import { useEffect, useState } from "react";

import { useShopPathname } from "@/i18n/client/use-shop-pathname";

import { SUBMIT_RESET_MS } from "./SearchBar.constants";

/** Held as the page it was sent from, so arriving anywhere else ends it by itself. */
export function useSubmitGuard() {
  const pathname = useShopPathname();
  const [submittedFrom, setSubmittedFrom] = useState<string | null>(null);
  const submitting = submittedFrom === pathname;
  useEffect(() => {
    if (!submitting) return;
    const timer = setTimeout(() => setSubmittedFrom(null), SUBMIT_RESET_MS);
    return () => clearTimeout(timer);
  }, [submitting]);
  return { submitting, markSubmitted: () => setSubmittedFrom(pathname) };
}
