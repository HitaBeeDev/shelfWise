"use client";

import { orderStatusSchema } from "@shelfwise/shared";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { ADMIN_ORDER_STATUS_LABEL } from "@/lib/order-status/order-status.constants";

import { FilterField } from "./FilterField";
import { useDebouncedSearch } from "./use-debounced-search";
import { useOrdersUrl } from "./use-orders-url";

export function Filters() {
  const { view, set } = useOrdersUrl();
  const { status, from, to, q } = view.query;
  const [text, setText] = useDebouncedSearch(q, (next) => set({ q: next }));
  const filtered = Boolean(status || from || to || q);

  return (
    <div
      role="search"
      aria-label="Filter orders"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,1fr)_12rem_10rem_10rem_auto] lg:items-end"
    >
      <FilterField label="Search">
        {(id) => (
          <Input
            id={id}
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Order number or email"
            autoComplete="off"
            spellCheck={false}
          />
        )}
      </FilterField>
      <FilterField label="Status">
        {(id) => (
          <Select
            id={id}
            value={status ?? ""}
            onChange={(e) => set({ status: e.target.value || undefined })}
          >
            <option value="">All statuses</option>
            {orderStatusSchema.options.map((s) => (
              <option key={s} value={s}>
                {ADMIN_ORDER_STATUS_LABEL[s]}
              </option>
            ))}
          </Select>
        )}
      </FilterField>
      <FilterField label="From">
        {(id) => (
          <Input
            id={id}
            type="date"
            value={from ?? ""}
            max={to}
            onChange={(e) => set({ from: e.target.value || undefined })}
          />
        )}
      </FilterField>
      <FilterField label="To">
        {(id) => (
          <Input
            id={id}
            type="date"
            value={to ?? ""}
            min={from}
            onChange={(e) => set({ to: e.target.value || undefined })}
          />
        )}
      </FilterField>
      <Button
        variant="ghost"
        disabled={!filtered}
        onClick={() => {
          setText("");
          set({ status: undefined, from: undefined, to: undefined, q: undefined });
        }}
        className="justify-self-start"
      >
        Clear filters
      </Button>
    </div>
  );
}
