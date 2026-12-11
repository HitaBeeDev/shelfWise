"use client";

import { buyBoxAction, buyBoxActionLabel } from "@/components/shop/book/buy-box-actions";
import { cn } from "@/lib/utils";

import { Heart } from "./Heart";

interface HeartButtonProps {
  filled: boolean;
  label: string;
  title: string;
  text: string;
  pressed?: boolean;
  onClick: () => void;
}

export function HeartButton({ filled, label, title, text, pressed, onClick }: HeartButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      title={title}
      onClick={onClick}
      className={cn(buyBoxAction, filled && "text-accent")}
    >
      <Heart filled={filled} />
      <span className={buyBoxActionLabel}>{text}</span>
    </button>
  );
}
