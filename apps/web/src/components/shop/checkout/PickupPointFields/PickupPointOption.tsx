"use client";

import type { demoPickupPoints } from "@shelfwise/shared";

import { useLang } from "@/i18n/client/use-lang";
import { cn } from "@/lib/utils";

import { distance } from "./distance";

interface PickupPointOptionProps {
  point: ReturnType<typeof demoPickupPoints>[number];
  checked: boolean;
  onPick: () => void;
}

export function PickupPointOption({ point, checked, onPick }: PickupPointOptionProps) {
  const decimal = useLang() === "de" ? "," : ".";
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-sm border border-line-strong bg-surface px-4 py-3",
        "has-checked:border-ink has-checked:ring-1 has-checked:ring-ink",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
      )}
    >
      <input
        type="radio"
        name="pickup-point"
        value={point.number}
        checked={checked}
        onChange={onPick}
        className="size-4 accent-accent"
      />
      <span className="grid flex-1">
        <span className="font-medium text-ink">{point.name}</span>
        <span className="text-xs text-ink-muted">
          {point.street}, {point.postalCode} {point.city}
        </span>
      </span>
      <span className="text-xs text-ink-muted tabular-nums">
        {distance(point.distanceMeters, decimal)}
      </span>
    </label>
  );
}
