"use client";

import { type ReactNode, useState } from "react";

/**
 * When `swapKey` changes, the old value stays on top for a moment to go out while the new
 * one comes in. One old copy at most.
 */
export function Swap({
  swapKey,
  value,
  render = (v) => v,
  out,
  inAttr,
  className,
}: {
  swapKey: string | number;
  value: string;
  render?: (value: string) => ReactNode;
  out: string;
  inAttr: string;
  className?: string;
}) {
  const [state, setState] = useState({ key: swapKey, now: value, old: null as string | null });
  if (state.key !== swapKey) setState({ key: swapKey, now: value, old: state.now });
  else if (state.now !== value) setState({ ...state, now: value });
  return (
    <span className={`inline-grid ${className ?? ""}`}>
      {state.old !== null && (
        <span
          key={`o${state.key}`}
          {...{ [out]: "" }}
          onAnimationEnd={() => setState((s) => ({ ...s, old: null }))}
          className="col-start-1 row-start-1"
        >
          {render(state.old)}
        </span>
      )}
      <span
        key={`i${state.key}`}
        {...(state.old !== null ? { [inAttr]: "" } : {})}
        className="col-start-1 row-start-1"
      >
        {render(value)}
      </span>
    </span>
  );
}
