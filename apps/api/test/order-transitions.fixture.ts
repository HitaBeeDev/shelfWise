import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";
import type { OrderStatus } from "@shelfwise/shared";

import { AppModule } from "../src/app.module.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import { OrderTransactions } from "../src/modules/events/order-transactions.js";
import { transitionOrder } from "../src/modules/orders/transition-order.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testOrderNumber } from "./setup/order-number.js";

export function setup() {
  let prisma: PrismaService;
  let transactions: OrderTransactions;
  let events: AdminEvents;
  let close: () => Promise<void>;
  const email = `transition-${randomUUID().slice(0, 8)}@example.test`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = await module.init();
    prisma = app.get(PrismaService);
    transactions = app.get(OrderTransactions);
    events = app.get(AdminEvents);
    close = () => app.close();
  }, 60_000);

  afterEach(() => vi.restoreAllMocks());

  afterAll(async () => {
    if (prisma) await prisma.order.deleteMany({ where: { email } });
    await close?.();
  });

  const orderIn = async (status: OrderStatus) => {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        status,
        subtotalCents: 1299,
        shippingCents: 395,
        vatCents: 111,
        totalCents: 1694,
        shippingAddress: {},
      },
    });
    return id;
  };
  const state = async (id: string) => {
    const order = await prisma.order.findUniqueOrThrow({
      where: { id },
      select: {
        status: true,
        cancelReason: true,
        statusEvents: { select: { status: true }, orderBy: { at: "asc" } },
      },
    });
    return { ...order, statusEvents: order.statusEvents.map((e) => e.status) };
  };
  const move = (id: string, from: OrderStatus, to: OrderStatus, data = {}) =>
    transactions.run((tx) => transitionOrder(tx, id, from, to, data));

  return {
    orderIn,
    move,
    state,
    get transactions() {
      return transactions;
    },
    get prisma() {
      return prisma;
    },
    get events() {
      return events;
    },
  };
}
