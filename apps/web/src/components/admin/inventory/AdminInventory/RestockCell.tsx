"use client";

import type { InventoryRow } from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { Button } from "@/components/ui/Button";

import { smallInput } from "./AdminInventory.constants";
import { Query } from "./AdminInventory.types";
import { readCount } from "./read-count";
import { useStockUpdate } from "./use-stock-update";

export function RestockCell({ row, query }: { row: InventoryRow; query: Query }) {
  const mutation = useStockUpdate(row, query);
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);
  const id = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const quantity = readCount(value, 1);
    if (quantity === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    mutation.mutate({ mode: "add", quantity }, { onSuccess: () => setValue("") });
  };

  return (
    <form onSubmit={submit} className="flex items-center justify-end gap-1.5">
      <label htmlFor={id} className="sr-only">
        Copies to add to {row.title}
      </label>
      <input
        id={id}
        inputMode="numeric"
        placeholder="+0"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setInvalid(false);
        }}
        aria-invalid={invalid || undefined}
        title={invalid ? "Enter a whole number from 1" : undefined}
        className={smallInput}
      />
      <Button type="submit" size="sm" variant="secondary" loading={mutation.isPending}>
        Add
      </Button>
    </form>
  );
}
