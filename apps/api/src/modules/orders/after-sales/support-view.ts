import type { SupportRequest, SupportTopic } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";

export const supportSelect = {
  id: true,
  number: true,
  topic: true,
  message: true,
  status: true,
  answer: true,
  attachments: true,
  createdAt: true,
  answeredAt: true,
  order: { select: { number: true } },
} satisfies Prisma.SupportRequestSelect;
type Row = Prisma.SupportRequestGetPayload<{ select: typeof supportSelect }>;

export const toRequest = (row: Row): SupportRequest => ({
  id: row.id,
  number: row.number,
  topic: row.topic as SupportTopic,
  orderNumber: row.order?.number ?? null,
  message: row.message,
  status: row.status as SupportRequest["status"],
  answer: row.answer,
  attachmentCount: (row.attachments as string[]).length,
  createdAt: row.createdAt.toISOString(),
  answeredAt: row.answeredAt?.toISOString() ?? null,
});
