"use client";

import { type KeyboardEvent, useState } from "react";

import type { ComboboxOption } from "./combobox.types";

/** Up/Down move, Enter picks, Escape closes. */
export function useCombobox(
  value: string,
  options: ComboboxOption[],
  onSelect: (option: ComboboxOption) => void,
) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const showList = open && value.trim().length > 0;
  const activeIndex = Math.min(active, options.length - 1);

  const pick = (option: ComboboxOption) => {
    onSelect(option);
    setOpen(false);
    setActive(0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && showList) {
      // Never submit the surrounding form from the picker.
      e.preventDefault();
      const option = options[activeIndex];
      if (option) pick(option);
    } else if (e.key === "Escape" && showList) {
      e.preventDefault();
      setOpen(false);
    }
  };

  return { showList, activeIndex, setOpen, setActive, pick, onKeyDown };
}
