import type { CSSProperties } from "react";

export const delay = (d: number) => ({ "--d": d }) as CSSProperties;
