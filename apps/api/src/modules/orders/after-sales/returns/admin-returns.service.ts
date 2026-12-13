import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  cacheTags,
  NO_SHIP_BACK,
  type OrderReturn,
  RETURN_TRANSITIONS,
  type ReturnReason,
  type ReturnStatus,
} from "@shelfwise/shared";

import { CacheInvalidationService } from "../../../../cache/cache-invalidation.service.js";
import { isUuid } from "../../../../common/uuid.js";
import { PrismaService } from "../../../../prisma/prisma.service.js";
import { PaymentGateway } from "../../../payments/payment-gateway.js";
import { appendReturnStatus, restockReturnedItems } from "./return-history.js";
import type { ReturnedItem } from "./return-lines.js";
import { ReturnNotices } from "./return-notices.js";
import { type RefundToStart, refundToStart } from "./return-refund.js";
import { NO_RETURN, returnSelect as select, toReturn } from "./return-view.js";

/** The returns queue staff work through. */
@Injectable()
export class AdminReturnsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGateway,
    private readonly notices: ReturnNotices,
    private readonly cache: CacheInvalidationService,
  ) {}

  async list(): Promise<{ returns: OrderReturn[] }> {
    const rows = await this.prisma.returnRequest.findMany({
      where: {
        order: { isDemo: false },
        status: { in: ["REQUESTED", "APPROVED", "RECEIVED", "REFUND_STARTED"] },
      },
      select,
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    return { returns: rows.map(toReturn) };
  }

  /**
   * RECEIVED restocks. REFUND_STARTED requests the refund after commit and becomes REFUNDED
   * once the provider accepts.
   */
  async update(id: string, status: ReturnStatus): Promise<OrderReturn> {
    if (!isUuid(id)) throw new NotFoundException(NO_RETURN);
    let refund: RefundToStart | null = null;
    let restocked: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      const [row] = await tx.$queryRaw<{ status: string; orderId: string }[]>`
        SELECT status, order_id::text AS "orderId" FROM return_requests
        WHERE id = ${id}::uuid FOR UPDATE`;
      if (!row) throw new NotFoundException(NO_RETURN);
      const from = row.status as ReturnStatus;
      if (!RETURN_TRANSITIONS[from].includes(status)) {
        throw new ConflictException(`A return that is ${from} can't become ${status}.`);
      }
      const ret = await tx.returnRequest.findUniqueOrThrow({ where: { id }, select });
      if (status === "RECEIVED" && !NO_SHIP_BACK.includes(ret.reason as ReturnReason)) {
        restocked = await restockReturnedItems(tx, ret.items as ReturnedItem[]);
      }
      if (status === "REFUND_STARTED")
        refund = await refundToStart(tx, id, row.orderId, ret.refundCents);
      await appendReturnStatus(tx, id, status);
    });

    if (refund) {
      const { pi, orderId, cents, before } = refund;
      if (cents > 0) await this.gateway.refundAmount(pi, orderId, cents, `return-${id}`, before);
      await this.prisma.$transaction((tx) => appendReturnStatus(tx, id, "REFUNDED"));
    }
    if (restocked.length > 0) {
      await this.cache.invalidate([
        cacheTags.books,
        ...restocked.map((slug) => cacheTags.book(slug)),
      ]);
    }
    const row = await this.prisma.returnRequest.findUniqueOrThrow({ where: { id }, select });
    await this.notices.notify(id, row.status);
    return toReturn(row);
  }
}
