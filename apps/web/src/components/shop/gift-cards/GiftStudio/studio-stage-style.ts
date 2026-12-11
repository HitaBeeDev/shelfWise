import type { GiftCardDesign } from "@shelfwise/shared";
import type { CSSProperties } from "react";

import { STUDIO } from "../designs";

/** The page takes the chosen design's colours; the controls read them as CSS variables. */
export function studioStageStyle(design: GiftCardDesign): CSSProperties {
  const d = STUDIO[design];
  return {
    backgroundColor: d.stage,
    color: d.stageText,
    "--st-bg": d.stage,
    "--st-fg": d.stageText,
  } as CSSProperties;
}
