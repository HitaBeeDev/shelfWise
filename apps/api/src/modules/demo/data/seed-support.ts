import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { newSupportNumber } from "../../orders/after-sales/support-number.js";
import { daysBefore } from "./demo-days.js";

export async function seedSupport(
  tx: Prisma.TransactionClient,
  userId: string,
  orderId: string | undefined,
  now: Date,
) {
  const { email, name } = DEMO_ACCOUNTS.guest;
  const from = { userId, email, name };
  await tx.supportRequest.createMany({
    data: [
      {
        ...from,
        number: newSupportNumber(),
        topic: "ORDER_QUESTION",
        orderId: orderId ?? null,
        message: "Example conversation: can I still change the delivery address of my order?",
        status: "CLOSED",
        answer:
          "Example reply: yes, as long as the parcel hasn't left us. Open the order and choose " +
          "“Change address”.",
        createdAt: daysBefore(now, 34),
        answeredAt: daysBefore(now, 33),
      },
      {
        ...from,
        number: newSupportNumber(),
        topic: "OTHER",
        message: "Example conversation: could you recommend something like The Midnight Library?",
        status: "ANSWERED",
        answer:
          "Example reply: try the search with “like The Midnight Library, but hopeful”. It " +
          "understands descriptions as well as titles.",
        createdAt: daysBefore(now, 6),
        answeredAt: daysBefore(now, 5),
      },
    ],
  });
}
