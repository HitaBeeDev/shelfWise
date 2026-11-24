import { randomInt } from "node:crypto";

import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import {
  orderNumberSchema,
  type supportInputSchema,
  type SupportRequest,
  type SupportTopic,
} from "@shelfwise/shared";
import type { z } from "zod";

import type { RequestUser } from "../../../common/request-user.js";
import { isUuid } from "../../../common/uuid.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmailQueue } from "../../../queues/email.queue.js";

type SupportInput = z.output<typeof supportInputSchema>;

const select = {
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
type Row = Prisma.SupportRequestGetPayload<{ select: typeof select }>;

const toRequest = (row: Row): SupportRequest => ({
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

/**
 * ★ Support (CHECKLIST 25.9 "contact support about this order", "report a problem";
 * 25.14 contact form and history). A request may name an order, but only one of the
 * sender's own (signed-in owner); anyone else's number is ignored rather than linked, so
 * a guest can't attach themselves to another customer's order. Guests give an email to
 * be answered at. Staff answer in the admin; the answer is emailed and shows in the
 * account's history.
 */
@Injectable()
export class SupportService {
  private readonly log = new Logger("Support");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
  ) {}

  async create(user: RequestUser | null, input: SupportInput): Promise<SupportRequest> {
    const account = user
      ? await this.prisma.user.findUnique({
          where: { id: user.id },
          select: { email: true, name: true },
        })
      : null;
    const email = account?.email ?? input.email;
    if (!email) throw new BadRequestException("Tell us an email address to answer you at.");
    let orderId: string | null = null;
    if (input.orderNumber && orderNumberSchema.safeParse(input.orderNumber).success && user) {
      const order = await this.prisma.order.findUnique({
        where: { number: input.orderNumber },
        select: { id: true, userId: true },
      });
      if (order?.userId === user.id) orderId = order.id;
    }
    const row = await this.prisma.supportRequest.create({
      data: {
        // Unique without a counter: time plus randomness (the row's id stays internal).
        number: `SR-${Date.now().toString(36).toUpperCase()}${randomInt(36 ** 2)
          .toString(36)
          .toUpperCase()}`,
        userId: user?.id ?? null,
        email,
        name: account?.name ?? input.name ?? null,
        topic: input.topic,
        orderId,
        message: input.message,
        attachments: input.attachments,
      },
      select,
    });
    this.log.log(`Support request ${row.number} (${input.topic})`);
    return toRequest(row);
  }

  async list(userId: string): Promise<{ requests: SupportRequest[] }> {
    const rows = await this.prisma.supportRequest.findMany({
      where: { userId },
      select,
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return { requests: rows.map(toRequest) };
  }

  async adminList(): Promise<{ requests: SupportRequest[] }> {
    const rows = await this.prisma.supportRequest.findMany({
      where: { status: "OPEN" },
      select,
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    return { requests: rows.map(toRequest) };
  }

  async answer(id: string, answer: string, close: boolean): Promise<SupportRequest> {
    if (!isUuid(id)) throw new NotFoundException("No support request with that id.");
    const row = await this.prisma.supportRequest
      .update({
        where: { id },
        data: { answer, answeredAt: new Date(), status: close ? "CLOSED" : "ANSWERED" },
        select,
      })
      .catch(() => {
        throw new NotFoundException("No support request with that id.");
      });
    await this.emails
      .enqueueNotice({ notice: "support", refId: id, key: row.answeredAt!.toISOString() })
      .catch((error: unknown) => this.log.error(`Support answer not queued: ${String(error)}`));
    return toRequest(row);
  }
}
