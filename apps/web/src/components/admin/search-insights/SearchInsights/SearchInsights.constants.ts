"use client";

export const PERIODS = [7, 30, 90] as const;

export const percent = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 1,
});

export const count = new Intl.NumberFormat("en-GB");
