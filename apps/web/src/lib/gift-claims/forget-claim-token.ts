import { safeStorage, type WritableStorage } from "@/lib/safe-storage";

import { readClaimTokens } from "./read-claim-tokens";
import { writeClaimTokens } from "./write-claim-tokens";

export function forgetClaimToken(
  shareToken: string,
  productId: string,
  storage: WritableStorage | undefined = safeStorage(),
): void {
  const { [productId]: _gone, ...rest } = readClaimTokens(shareToken, storage);
  writeClaimTokens(shareToken, rest, storage);
}
