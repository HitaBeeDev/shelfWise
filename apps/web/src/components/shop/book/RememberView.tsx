"use client";

import { useEffect } from "react";

import { rememberViewed } from "@/lib/recently-viewed";

/** Puts this book at the front of the browser's recently viewed list (CHECKLIST 25.2). */
export function RememberView({ bookId }: { bookId: string }) {
  useEffect(() => {
    rememberViewed(bookId);
  }, [bookId]);
  return null;
}
