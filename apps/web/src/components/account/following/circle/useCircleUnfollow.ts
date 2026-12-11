"use client";

import type { RefObject } from "react";

import { leave } from "@/lib/use-flip/leave";

import { useCircle } from "../use-circle";

/** After an unfollow, focus moves to the neighbour's Follow button. */
export function useCircleUnfollow(listRef: RefObject<HTMLUListElement | null>) {
  const circle = useCircle();
  return async (slug: string) => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-flip="${CSS.escape(slug)}"]`);
    const neighbour = (el?.nextElementSibling ?? el?.previousElementSibling) as HTMLElement | null;
    const out = leave(el);
    await out.done;
    try {
      await circle.setFollowing({ slug }, false);
      if (neighbour) neighbour.querySelector<HTMLElement>("button[aria-pressed]")?.focus();
      // The last writer left: the page recomposes; focus goes to "Find an author…".
      else
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>('input[type="search"][autocomplete="off"]')?.focus(),
        );
    } catch {
      out.restore();
      throw new Error("refused");
    }
  };
}
