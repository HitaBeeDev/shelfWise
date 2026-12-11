import type { Pair } from "./define";
import { areas } from "./messages.constants";

export const pick = (index: 0 | 1) =>
  Object.fromEntries(
    Object.entries(areas as Record<string, Pair>).map(([key, pair]) => [key, pair[index]]),
  );
