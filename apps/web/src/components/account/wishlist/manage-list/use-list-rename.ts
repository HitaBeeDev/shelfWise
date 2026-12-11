"use client";

import type { WishlistList } from "@shelfwise/shared";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";

const CONFIRM_MS = 1600;

export type RenameState = "idle" | "saving" | "saved";

/** The parent mounts a fresh dialog for each opening, so it starts from the saved name. */
export function useListRename(list: WishlistList) {
  const wishlist = useWishlist();
  const [name, setName] = useState(list.name);
  const [rename, setRename] = useState<RenameState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const trimmed = name.trim();
  const pending = list.id === "pending";
  const canRename = !pending && rename !== "saving" && trimmed !== "" && trimmed !== list.name;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canRename) return;
    clearTimeout(timer.current);
    setRename("saving");
    try {
      await wishlist.renameList(list.id, trimmed);
      setName(trimmed);
      setRename("saved");
      timer.current = setTimeout(() => setRename("idle"), CONFIRM_MS);
    } catch {
      // The toast says why; the name stays to be fixed.
      setRename("idle");
    }
  };

  return {
    name,
    trimmed,
    rename,
    canRename,
    submit,
    change: (value: string) => {
      setName(value);
      if (rename === "saved") setRename("idle");
    },
  };
}
