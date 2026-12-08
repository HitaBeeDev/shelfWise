"use client";

import { useEffect, useRef } from "react";

import { useViewHistory } from "@/components/shop/personal/use-view-history";

/**
 * Only while "Remember books I look at" is on.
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
