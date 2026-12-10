import { ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { type OrderReturn, returnEligibility } from "@shelfwise/shared";

import type { RequestUser } from "../../../../common/request-user.js";
import { isUuid } from "../../../../common/uuid.js";
import { PrismaService } from "../../../../prisma/prisma.service.js";
import { returnLabel } from "./return-label.js";
import { refundFor, returnedSoFar, type ReturnInput, returnLines } from "./return-lines.js";
import { ReturnNotices } from "./return-notices.js";
import { deliveredAt, ownReturnOrder, shippedAt } from "./return-orders.js";
import { NO_RETURN, returnSelect as select, toReturn } from "./return-view.js";

/**
 * A reader's returns. Eligible requests are approved at once so the label is ready
 * immediately. Refunds are partial refunds keyed per return.
 */
@Injectable()
export class ReturnsService {
  private readonly log = new Logger("Returns");

  constructor(
    private readonly prisma: PrismaService,
    private readonly notices: ReturnNotices,
  ) {}

  async list(user: RequestUser, number: string): Promise<{ returns: OrderReturn[] }> {
    const order = await ownReturnOrder(this.prisma, user, number);
    const rows = await this.prisma.returnRequest.findMany({
      where: { orderId: order.id },
      select,
      orderBy: { createdAt: "desc" },
    });
    return { returns: rows.map(toReturn) };
  }

  async create(
    user: RequestUser,
    number: string,
    input: ReturnInput,
    now = new Date(),
  ): Promise<OrderReturn> {
    const created = await this.prisma.$transaction(async (tx) => {
      const order = await ownReturnOrder(tx, user, number);
      const eligible = returnEligibility({
        status: order.status,
        deliveredAt: deliveredAt(order),
        shippedAt: shippedAt(order),
        reason: input.reason,
        now,
      });
      if (!eligible.ok) throw new ConflictException(eligible.message);

      const earlier = await tx.returnRequest.findMany({
        where: { orderId: order.id, status: { not: "REJECTED" } },
        select: { items: true },
      });
      const returned = returnedSoFar(earlier);
      const items = returnLines(order, input, returned);
      const count = await tx.returnRequest.count({ where: { orderId: order.id } });
      const at = now.toISOString();
      return tx.returnRequest.create({
        data: {
          number: `RT-${order.number.slice(3)}-${count + 1}`,
          orderId: order.id,
          userId: user.id,
          status: "APPROVED",
          reason: input.reason,
          resolution: input.resolution,
          description: input.description || null,
          items: items.map(({ itemId, title, quantity }) => ({ itemId, title, quantity })),
          refundCents: refundFor(order, input, items, returned),
          photos: input.photos,
          history: [
            { status: "REQUESTED", at },
            { status: "APPROVED", at },
          ],
        },
        select,
      });
    });
    await this.notices.notify(created.id, "APPROVED");
    this.log.log(`Return ${created.number} for ${number}: ${input.reason}, ${input.resolution}`);
    return toReturn(created);
  }

  async label(user: RequestUser, number: string, id: string) {
    const order = await ownReturnOrder(this.prisma, user, number);
    const row = isUuid(id)
      ? await this.prisma.returnRequest.findFirst({ where: { id, orderId: order.id }, select })
      : null;
    if (!row) throw new NotFoundException(NO_RETURN);
    const ret = toReturn(row);
    if (!ret.needsLabel) throw new ConflictException("Nothing needs to be sent back for this one.");
    if (ret.status === "REJECTED") throw new ConflictException("This return wasn't accepted.");
    const from = order.shippingAddress as Record<string, string>;
    return { filename: `Retourenschein-${ret.number}.pdf`, pdf: returnLabel(ret, from) };
  }
}
