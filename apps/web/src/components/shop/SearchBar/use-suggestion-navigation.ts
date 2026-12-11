"use client";

import { useState } from "react";

import { useLocalizedRouter } from "@/i18n/client/use-localized-router";

import type { Option } from "./SearchBar.types";

/** Whether the suggestions are open, which one is highlighted, and following one. */
export function useSuggestionNavigation(onExample: (q: string) => void) {
  const router = useLocalizedRouter();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const close = () => {
    setOpen(false);
    setActive(-1);
  };
  const go = (option: Option) => {
    close();
    if (option.kind === "example") {
      onExample(option.q);
      return;
    }
    router.push(option.href);
  };
  return { open, setOpen, active, setActive, close, go };
}
