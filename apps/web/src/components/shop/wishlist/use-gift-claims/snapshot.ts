import { readClaimTokens } from "@/lib/gift-claims/read-claim-tokens";

import { snapshots } from "./use-gift-claims.constants";

export const snapshot = (shareToken: string) => {
  if (!snapshots.has(shareToken)) snapshots.set(shareToken, readClaimTokens(shareToken));
  return snapshots.get(shareToken)!;
};
