"use client";

/** The expanding gallery is a desktop layout; below this it is a swipe row. */
export const WIDE = "(min-width: 1024px)";

/** The Edit's open panel takes ≈ 40% of the row; the Index's ≈ 37%. */
export const OPEN_GROW = { edit: 3.3, index: 2.35 } as const;
