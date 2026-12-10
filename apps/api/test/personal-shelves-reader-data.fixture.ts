import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";

export async function seedReaders(
  prisma: PrismaService,
  tag: string,
  reader: string,
  newcomer: string,
  orderId: string,
  productId: string,
): Promise<void> {
  await prisma.user.createMany({
    data: [
      // Both consented to personalised suggestions (without it: personalization.e2e-spec.ts).
      { id: reader, email: `ps-${tag}@example.test`, name: "Reader", personalizedAt: new Date() },
      {
        id: newcomer,
        email: `ps-${tag}-new@example.test`,
        name: "Newcomer",
        personalizedAt: new Date(),
      },
    ],
  });
  await prisma.order.create({
    data: {
      id: orderId,
      number: testOrderNumber(orderId),
      userId: reader,
      email: `ps-${tag}@example.test`,
      status: "DELIVERED",
      subtotalCents: 1000,
      shippingCents: 0,
      vatCents: 65,
      totalCents: 1000,
      shippingAddress: {},
      items: {
        create: {
          productId,
          title: "PS s1",
          authorNames: "Author A",
          format: "PAPERBACK",
          isbn: testIsbn(),
          unitPriceCents: 1000,
          quantity: 1,
          vatRateBps: 700,
        },
      },
    },
  });
}

export async function clearTestData(
  prisma: PrismaService,
  options: {
    orderId: string;
    userIds: string[];
    book: Record<string, string>;
    work: Record<string, string>;
    seriesId: string;
    authorIds: string[];
    genreId: string;
    parentGenreId: string;
  },
): Promise<void> {
  const { orderId, userIds, book, work, seriesId, authorIds, genreId, parentGenreId } = options;
  await prisma.order.deleteMany({ where: { id: orderId } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.product.deleteMany({ where: { id: { in: Object.values(book) } } });
  await prisma.work.deleteMany({ where: { id: { in: Object.values(work) } } });
  await prisma.series.deleteMany({ where: { id: seriesId } });
  await prisma.author.deleteMany({ where: { id: { in: authorIds } } });
  await prisma.genre.deleteMany({ where: { id: genreId } });
  await prisma.genre.deleteMany({ where: { id: parentGenreId } });
}
