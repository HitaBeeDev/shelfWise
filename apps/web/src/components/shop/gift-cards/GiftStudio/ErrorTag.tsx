"use client";

import { type ReactNode } from "react";

/** A light tag so it reads on any of the stage colours. */
export function ErrorTag({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="justify-self-start bg-[#fbfaf5] px-2 py-0.5 text-xs font-medium text-[#a52a1a]"
    >
      {children}
    </p>
  );
}
