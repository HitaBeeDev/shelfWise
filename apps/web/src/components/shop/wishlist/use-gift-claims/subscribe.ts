import { listeners } from "./use-gift-claims.constants";

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
