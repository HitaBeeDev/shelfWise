import type { AuthUser } from "@shelfwise/shared";

import { routes } from "@/lib/routes";

/** Demo visitors start at the account overview, whatever page they came from. */
export const signedInDestination = (user: AuthUser, next: string): string =>
  user.demo ? routes.account() : next;
