import type { KeyboardEvent } from "react";

/**
 * The form sits inside checkout's own <form>, so Enter in a field pays here instead of
 * submitting the order form again.
 */
export function payOnEnter(event: KeyboardEvent<HTMLDivElement>, pay: () => void) {
  const target = event.target as HTMLInputElement;
  if (
    event.key === "Enter" &&
    target.tagName === "INPUT" &&
    !["checkbox", "radio"].includes(target.type)
  ) {
    event.preventDefault();
    pay();
  }
}
