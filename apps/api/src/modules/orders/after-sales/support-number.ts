import { randomInt } from "node:crypto";

/** Time plus randomness; the row id stays internal. */
export const newSupportNumber = (): string =>
  `SR-${Date.now().toString(36).toUpperCase()}${randomInt(36 ** 2)
    .toString(36)
    .toUpperCase()}`;
