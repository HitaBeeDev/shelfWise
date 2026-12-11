"use client";

import { updateOrderStatusInputSchema } from "@shelfwise/shared";
import { type FormEvent, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

import { ActionProps } from "./OrderDrawer.types";
import { unshippedLines } from "./unshipped-lines";

export function ShipForm({ order, onSubmit, pending }: ActionProps) {
  const id = useId();
  const [tracking, setTracking] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Split shipments: untick lines to send them in a later parcel.
  const open = unshippedLines(order);
  const [picked, setPicked] = useState<string[]>(() => open.map((i) => i.id));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (picked.length === 0) {
      setError("Pick at least one line for this parcel.");
      return;
    }
    const parsed = updateOrderStatusInputSchema.safeParse({
      action: "SHIP",
      trackingNumber: tracking,
      ...(picked.length < open.length ? { itemIds: picked } : {}),
    });
    if (!parsed.success) {
      setError("Enter the tracking number (at least 3 characters).");
      return;
    }
    setError(null);
    onSubmit(parsed.data);
  };

  return (
    <form onSubmit={submit} className="grid gap-1.5" aria-label={`Ship ${order.number}`}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        Tracking number
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
        />
        <Button
          type="button"
          variant="ghost"
          className="shrink-0"
          onClick={() => setTracking(`DEMO${Date.now().toString(36).toUpperCase()}`)}
        >
          Demo number
        </Button>
        <Button type="submit" loading={pending} className="shrink-0">
          {picked.length < open.length ? "Ship this parcel" : "Mark as shipped"}
        </Button>
      </div>
      {open.length > 1 && (
        <fieldset className="grid gap-1 pt-1">
          <legend className="text-xs text-ink-muted">In this parcel</legend>
          {open.map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-accent"
                checked={picked.includes(item.id)}
                onChange={(e) =>
                  setPicked(
                    e.target.checked ? [...picked, item.id] : picked.filter((p) => p !== item.id),
                  )
                }
              />
              {item.quantity} × {item.title}
            </label>
          ))}
        </fieldset>
      )}
      {order.shipments.length > 0 && (
        <p className="text-xs text-ink-muted">
          Already shipped: {order.shipments.map((sh) => sh.trackingNumber).join(", ")}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
