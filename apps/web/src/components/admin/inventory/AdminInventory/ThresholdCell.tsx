"use client";

import type { InventoryRow } from "@shelfwise/shared";
import { useId, useState } from "react";

import { cn } from "@/lib/utils";

import { smallInput } from "./AdminInventory.constants";
import { Query } from "./AdminInventory.types";
import { readCount } from "./read-count";
import { useStockUpdate } from "./use-stock-update";

export function ThresholdCell({ row, query }: { row: InventoryRow; query: Query }) {
  const mutation = useStockUpdate(row, query);
  const [value, setValue] = useState(String(row.lowStockThreshold));
  const [invalid, setInvalid] = useState(false);
  const id = useId();

  const save = () => {
    const threshold = readCount(value, 0);
    if (threshold === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (threshold === row.lowStockThreshold) return;
    mutation.mutate(
      { mode: "threshold", lowStockThreshold: threshold },
      { onError: () => setValue(String(row.lowStockThreshold)) },
    );
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="flex justify-end"
    >
      <label htmlFor={id} className="sr-only">
        Low-stock alert threshold for {row.title}
      </label>
      <input
        id={id}
        inputMode="numeric"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setInvalid(false);
        }}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setValue(String(row.lowStockThreshold));
            setInvalid(false);
          }
        }}
        aria-invalid={invalid || undefined}
        aria-busy={mutation.isPending}
        title={invalid ? "Enter a whole number from 0" : "Saves when you leave the field"}
        className={cn(smallInput, mutation.isPending && "opacity-60")}
      />
    </form>
  );
}
