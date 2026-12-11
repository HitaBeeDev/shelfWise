import type { ReactNode } from "react";

export interface ComboboxOption {
  id: string;
  label: ReactNode;
  /** Text read by screen readers and used for the input after picking (if kept). */
  text: string;
  hint?: ReactNode;
}

export interface ComboboxProps {
  /** id of the input, so a `<label htmlFor>` points at it. */
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: ComboboxOption[];
  onSelect: (option: ComboboxOption) => void;
  loading?: boolean;
  placeholder?: string;
  /** Shown when the query has text but nothing matched. */
  emptyText?: string;
  invalid?: boolean;
  describedBy?: string;
}
