"use client";

/** The parcel's journey in the steps a reader thinks in; delays sit on a step. */
export const STEPS = [
  "LABEL_CREATED",
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
] as const;
