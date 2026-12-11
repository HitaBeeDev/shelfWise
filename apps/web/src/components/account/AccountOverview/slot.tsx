"use client";

import { type CSSProperties } from "react";

export const slot = (area: string, d: number) =>
  ({ gridArea: area, viewTransitionName: `ed-${AREA_NAME[area]}`, "--d": d }) as CSSProperties;

export const AREA_NAME: Record<string, string> = {
  lib: "library",
  dis: "discovery",
  cre: "credit",
  jou: "journal",
};
