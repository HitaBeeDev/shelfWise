"use client";

import type { WishlistList } from "@shelfwise/shared";
import { useEffect, useRef, useState } from "react";

import { useCartActions } from "@/components/providers/use-cart-actions";

import type { Stage } from "./add-all.types";

const RESULT_MS = 1800;

type Book = WishlistList["items"][number]["book"];

/** Adds the books, shows the result for a moment, then settles back to idle. */
export function useAddAllRun() {
  const cart = useCartActions();
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const [pressed, setPressed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const run = async (books: Book[]) => {
    if (stage.kind !== "idle" || books.length === 0) return;
    clearTimeout(timer.current);
    setPressed(true);
    setStage({ kind: "adding" });
    const result = await cart.addMany(books);
    setStage({ kind: "done", ...result });
    timer.current = setTimeout(() => setStage({ kind: "idle" }), RESULT_MS);
  };

  return { stage, pressed, run };
}
