import {
  NO_SHIP_BACK,
  type OrderReturn,
  type ReturnReason,
  type ReturnStatus,
} from "@shelfwise/shared";

import type { Prisma } from "../../../../generated/prisma/client.js";

export const NO_RETURN = "No return with that id.";

interface ReturnRow {
  id: string;
  number: string;
  status: string;
  reason: string;
  resolution: string;
  description: string | null;
  items: unknown;
  refundCents: number;
  photos: unknown;
  history: unknown;
  createdAt: Date;
  order: { number: string };
}

export const returnSelect = {
  id: true,
  number: true,
  status: true,
  reason: true,
  resolution: true,
  description: true,
  items: true,
  refundCents: true,
  photos: true,
  history: true,
  createdAt: true,
  order: { select: { number: true } },
} satisfies Prisma.ReturnRequestSelect;

export function toReturn(row: ReturnRow): OrderReturn {
  const reason = row.reason as ReturnReason;
  return {
    id: row.id,
    number: row.number,
    orderNumber: row.order.number,
    status: row.status as ReturnStatus,
    reason,
    resolution: row.resolution as OrderReturn["resolution"],
    description: row.description,
    items: row.items as OrderReturn["items"],
    refundCents: row.refundCents,
    photoCount: (row.photos as string[]).length,
    needsLabel: !NO_SHIP_BACK.includes(reason),
    history: row.history as OrderReturn["history"],
    createdAt: row.createdAt.toISOString(),
  };
}
