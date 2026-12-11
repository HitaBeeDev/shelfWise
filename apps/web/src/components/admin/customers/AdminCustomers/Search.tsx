"use client";

import { useEffect, useId, useState } from "react";

import { Input } from "@/components/ui/Input";

import { useCustomersUrl } from "./use-customers-url";

export function Search() {
  const { query, setQ } = useCustomersUrl();
  const [text, setText] = useState(query.q ?? "");
  const id = useId();

  useEffect(() => {
    const next = text.trim();
    if (next === (query.q ?? "")) return;
    const timer = setTimeout(() => setQ(next || undefined), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `setQ` is rebuilt every render
  }, [text, query.q]);

  return (
    <div role="search" aria-label="Find customers" className="grid max-w-md gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
        Search
      </label>
      <Input
        id={id}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Name or email"
        autoComplete="off"
        spellCheck={false}
      />
    </div>
  );
}
