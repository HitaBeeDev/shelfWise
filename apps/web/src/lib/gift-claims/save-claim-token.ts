import { safeStorage, type WritableStorage } from "@/lib/safe-storage";

import { readClaimTokens } from "./read-claim-tokens";
import { writeClaimTokens } from "./write-claim-tokens";

export function saveClaimToken(
  shareToken: string,
  productId: string,
  claimToken: string,
  storage: WritableStorage | undefined = safeStorage(),
): void {
  writeClaimTokens(
    shareToken,
    { ...readClaimTokens(shareToken, storage), [productId]: claimToken },
    storage,
  );
}
