import { cn } from "@/lib/utils";

/**
 * The shared form controls restyled for the account's dialogs only (checkout keeps its own):
 * 44px rectangles a shade lighter than the paper, regular-weight labels, and an ink
 * focus (a 2px ink outline just outside an ink border) instead of the blue ring. The
 * checkbox is ink rather than the accent.
 */
export const SQUARE_FIELDS = cn(
  "[&_label]:font-normal",
  "[&_input:not([type=checkbox])]:h-11 [&_select]:h-11",
  "[&_input]:rounded-none [&_input]:bg-surface/70 [&_select]:rounded-none [&_select]:bg-surface/70",
  "[&_textarea]:rounded-none [&_textarea]:bg-surface/70 [&_textarea:focus-visible]:border-ink [&_textarea:focus-visible]:ring-0 [&_textarea:focus-visible]:outline-2 [&_textarea:focus-visible]:outline-offset-1 [&_textarea:focus-visible]:outline-ink",
  "[&_input:focus-visible]:border-ink [&_select:focus-visible]:border-ink",
  "[&_input:focus-visible]:ring-0 [&_select:focus-visible]:ring-0",
  "[&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-ink",
  "[&_select:focus-visible]:outline-2 [&_select:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-ink",
  "[&_input[aria-invalid=true]]:border-danger [&_input[aria-invalid=true]:focus-visible]:outline-danger",
  "[&_input[type=checkbox]]:rounded-none [&_input[type=checkbox]:checked]:border-ink [&_input[type=checkbox]:checked]:bg-ink",
  "[&_input[type=checkbox]~svg]:text-paper",
);
