"use client";

import { useEffect, useId, useState } from "react";

import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";

import { useBooksUrl } from "./use-books-url";

export function Toolbar() {
  const { view, set } = useBooksUrl();
  const [text, setText] = useState(view.q ?? "");
  const ids = { q: useId(), active: useId() };

  useEffect(() => {
    const next = text.trim();
    if (next === (view.q ?? "")) return;
    const timer = setTimeout(() => set({ q: next || undefined }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `set` is rebuilt every render
  }, [text, view.q]);

  return (
    <div role="search" aria-label="Filter books" className="grid gap-3 sm:grid-cols-[1fr_12rem]">
      <div className="grid gap-1.5">
        <label
          htmlFor={ids.q}
          className="text-xs font-semibold tracking-wider text-ink-muted uppercase"
        >
          Search
        </label>
        <Input
          id={ids.q}
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Title, author or ISBN"
          autoComplete="off"
        />
      </div>
      <div className="grid gap-1.5">
        <label
          htmlFor={ids.active}
          className="text-xs font-semibold tracking-wider text-ink-muted uppercase"
        >
          Show
        </label>
        <Select
          id={ids.active}
          value={view.active}
          onChange={(e) => set({ active: e.target.value })}
        >
          <option value="all">All books</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </Select>
      </div>
    </div>
  );
}
