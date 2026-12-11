import type { ProductSummary } from "@shelfwise/shared";
import type { ReactNode } from "react";

import type { Tone } from "../home/gallery-tones/gallery-tones.types";

export interface BookCardProps {
  book: ProductSummary;
  /** `next/image` sizes for the cover; defaults fit the catalog grid. */
  sizes?: string;
  priority?: boolean;
  className?: string;
  children?: ReactNode;
  /**
   * The wishlist heart by default, so saving works the same on every shelf. `null` for none.
   */
  coverAction?: ReactNode;
  variant?: "plain" | "editorial";
  /** The editorial tile's field, when the grid chose it (tonesForBooks); else the book's own. */
  tone?: Tone;
}
