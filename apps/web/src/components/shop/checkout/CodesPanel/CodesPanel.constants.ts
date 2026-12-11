import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { cn } from "@/lib/utils";

import type { CheckoutCodes } from "./CodesPanel.types";

export const NO_CODES: CheckoutCodes = { giftCardCodes: [], useStoreCredit: false };

export const CODE_FIELD_CLASSES =
  "h-10 min-w-0 flex-1 rounded-none border-ink/40 bg-surface/70 font-mono uppercase focus-visible:border-ink focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

export const APPLY_BUTTON_CLASSES = cn(squareButton("outline"), "h-10 px-3");

export const REMOVE_LINK_CLASSES =
  "shrink-0 text-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
