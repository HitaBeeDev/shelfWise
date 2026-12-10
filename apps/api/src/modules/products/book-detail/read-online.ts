import type { ReadOnline } from "@shelfwise/shared";

import type { ReadOnlineAccess } from "../../../generated/prisma/client.js";

export const readOnlineSelect = { readOnlineAccess: true, readOnlineUrl: true } as const;

export function toReadOnline(row: {
  readOnlineAccess: ReadOnlineAccess | null;
  readOnlineUrl: string | null;
}): ReadOnline {
  return row.readOnlineAccess && row.readOnlineUrl
    ? { access: row.readOnlineAccess, url: row.readOnlineUrl }
    : null;
}
