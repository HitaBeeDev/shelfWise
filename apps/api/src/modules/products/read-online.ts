import type { ReadOnline } from "@shelfwise/shared";

import type { ReadOnlineAccess } from "../../generated/prisma/client.js";

/** The two columns, for a Prisma `select`. */
export const readOnlineSelect = { readOnlineAccess: true, readOnlineUrl: true } as const;

/** Columns → the response value (CHECKLIST 25.1): both set, or nothing to read. */
export function toReadOnline(row: {
  readOnlineAccess: ReadOnlineAccess | null;
  readOnlineUrl: string | null;
}): ReadOnline {
  return row.readOnlineAccess && row.readOnlineUrl
    ? { access: row.readOnlineAccess, url: row.readOnlineUrl }
    : null;
}
