"use client";

import { useEffect, useRef } from "react";

import { useViewHistory } from "@/components/shop/personal/use-view-history";

/**
 * Puts this book at the front of the reader's recently viewed list (CHECKLIST 25.2):
 * the account's when signed in, else this browser's. Only while "Remember books I look
 * at" is on, and once per book per page.
 */
export function RememberView({ bookId }: { bookId: string }) {
  const history = useViewHistory();
  const done = useRef<string | null>(null);
  useEffect(() => {
    if (!history || done.current === bookId) return;
    done.current = bookId;
    history.record(bookId);
  }, [history, bookId]);
  return null;
}
