import { PrismaService } from "../src/prisma/prisma.service.js";

export function orderPurchase(
  getPrisma: () => PrismaService,
  nextNumber: () => string,
  book: string,
  email: string,
  tag: string,
) {
  /** An order for `userId` (null = guest), `minutesAgo` old, with the given lines. */
  const orderFor = async (
    userId: string | null,
    minutesAgo: number,
    lines: [productId: string, quantity: number][] = [[book, 1]],
    extra: { status?: "PENDING" | "PAID"; authorizedAt?: Date } = {},
  ) => {
    const number = nextNumber();
    await getPrisma().order.create({
      data: {
        number,
        userId,
        email,
        status: extra.status ?? "PENDING",
        authorizedAt: extra.authorizedAt ?? null,
        subtotalCents: 1299,
        shippingCents: 395,
        vatCents: 111,
        totalCents: 1694,
        shippingAddress: {
          fullName: "A B",
          line1: "Str. 1",
          postalCode: "10115",
          city: "Berlin",
          country: "DE",
        },
        createdAt: new Date(Date.now() - minutesAgo * 60_000),
        items: {
          create: lines.map(([productId, quantity]) => ({
            productId,
            title: `Orders ${tag}`,
            authorNames: "Test Author",
            format: "PAPERBACK" as const,
            isbn: "9780000000002", // valid check digit, like every real snapshot
            unitPriceCents: 1299,
            quantity,
            vatRateBps: 700,
          })),
        },
      },
    });
    return number;
  };

  return { orderFor };
}
