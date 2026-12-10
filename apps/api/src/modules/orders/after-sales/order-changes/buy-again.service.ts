import { HttpException, Injectable } from "@nestjs/common";
import type { BuyAgainResult } from "@shelfwise/shared";

import type { RequestUser } from "../../../../common/request-user.js";
import { CartService } from "../../../cart/cart.service.js";
import { OrdersService } from "../../orders.service.js";

/** Puts a past order's books back in the cart, saying why any couldn't be. */
@Injectable()
export class BuyAgainService {
  constructor(
    private readonly orders: OrdersService,
    private readonly carts: CartService,
  ) {}

  async buyAgain(user: RequestUser, number: string): Promise<BuyAgainResult> {
    const order = await this.orders.get(user, number);
    const result: BuyAgainResult = { added: [], skipped: [] };
    for (const item of order.items) {
      if (!item.productId) {
        result.skipped.push({ title: item.title, reason: "This edition isn't sold any more." });
        continue;
      }
      try {
        await this.carts.addItem(
          { kind: "user", userId: user.id },
          { productId: item.productId, quantity: item.quantity },
        );
        result.added.push({ title: item.title, quantity: item.quantity });
      } catch (error) {
        if (!(error instanceof HttpException)) throw error;
        result.skipped.push({ title: item.title, reason: error.message });
      }
    }
    return result;
  }
}
