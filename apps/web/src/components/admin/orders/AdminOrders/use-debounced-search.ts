"use client";

import { useEffect, useState } from "react";

/** The search box's own text, sent to the URL 300 ms after typing stops. */
export function useDebouncedSearch(q: string | undefined, send: (q: string | undefined) => void) {
  const [text, setText] = useState(q ?? "");
  useEffect(() => {
    const next = text.trim();
    if (next === (q ?? "")) return;
    const timer = setTimeout(() => send(next || undefined), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `send` is rebuilt every render
  }, [text, q]);
  return [text, setText] as const;
}
