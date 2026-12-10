import { ConflictException, Injectable } from "@nestjs/common";
import {
  amountDue,
  type Order,
  orderChangeWindow,
  type OrderDeliveryUpdate,
} from "@shelfwise/shared";

import type { RequestUser } from "../../../../common/request-user.js";
import { Prisma } from "../../../../generated/prisma/client.js";
import { OrderTransactions } from "../../../events/order-transactions.js";
import { OrdersService } from "../../orders.service.js";
import { ChangeFollowUp } from "./change-follow-up.service.js";
import { lockOwnOrder, type NewAmount, retotal } from "./locked-order.js";

/** A new address or shipping method while the order is still at the warehouse. */
@Injectable()
export class DeliveryChangeService {
  constructor(
    private readonly transactions: OrderTransactions,
    private readonly orders: OrdersService,
    private readonly followUp: ChangeFollowUp,
  ) {}

  async updateDelivery(
    user: RequestUser,
    number: string,
    input: OrderDeliveryUpdate,
  ): Promise<Order> {
    let newAmount: NewAmount | null = null;
    const orderId = await this.transactions.run(async (tx) => {
      const order = await lockOwnOrder(tx, user, number);
      const changes = orderChangeWindow(order.status);
      if (!changes.canChangeAddress) {
        throw new ConflictException(changes.reason ?? "The address can't change any more.");
      }
      const method = input.shippingMethod ?? order.shippingMethod;
      if (method !== order.shippingMethod && !changes.canChangeMethod) {
        throw new ConflictException(changes.reason ?? "The shipping method can't change any more.");
      }
      const data: Prisma.OrderUpdateInput = {
        shippingAddress: input.shippingAddress,
        deliveryPoint: Prisma.DbNull,
        deliveryNote: input.deliveryNote || null,
      };
      if (method !== order.shippingMethod) {
        if (order.giftCardCents > 0) {
          throw new ConflictException("Orders paid with a gift card keep their shipping method.");
        }
        const totals = retotal(order, order.subtotalCents, method);
        Object.assign(data, totals.totals, { shippingMethod: method, promoCode: totals.promoCode });
        if (order.stripePaymentIntentId) {
          newAmount = { pi: order.stripePaymentIntentId, cents: amountDue(totals.totals) };
        }
      }
      await tx.order.update({ where: { id: order.id }, data, select: { id: true } });
      return order.id;
    });
    await this.followUp.afterCommit(orderId, null, newAmount, []);
    return this.orders.getById(orderId);
  }
}
