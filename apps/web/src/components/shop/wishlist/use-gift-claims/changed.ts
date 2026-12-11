import { listeners, snapshots } from "./use-gift-claims.constants";

export const changed = (shareToken: string) => {
  snapshots.delete(shareToken);
  for (const listener of listeners) listener();
};
