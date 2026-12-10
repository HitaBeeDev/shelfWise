import { randomInt } from "node:crypto";

import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { orderNumberSchema, type supportInputSchema, type SupportRequest } from "@shelfwise/shared";
import type { z } from "zod";

import type { RequestUser } from "../../../common/request-user.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { supportSelect as select, toRequest } from "./support-view.js";

type SupportInput = z.output<typeof supportInputSchema>;

/**
 * A request can only be linked to the sender's own order; anyone else's number is ignored,
 * so a guest can't attach themselves to another customer's order.
 */
@Injectable()
export class SupportService {
  private readonly log = new Logger("Support");

  constructor(private readonly prisma: PrismaService) {}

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
        // Time plus randomness; the row id stays internal.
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
}
