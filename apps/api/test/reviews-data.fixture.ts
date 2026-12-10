import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    key,
    workId,
    productId,
    buyer,
    refunded,
    orderIds,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    key: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    productId: `${string}-${string}-${string}-${string}-${string}`;
    buyer: `${string}-${string}-${string}-${string}-${string}`;
    refunded: `${string}-${string}-${string}-${string}-${string}`;
    orderIds: `${string}-${string}-${string}-${string}-${string}`[];
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: key, name: "Test" } });
  await prisma.work.create({ data: { id: workId, title: "Test Work" } });
  const isbn = testIsbn();
  await prisma.product.create({
    data: {
      id: productId,
      slug: key,
      isbn,
      workId,
      genreId,
      title: "Reviewed",
      description: "Private review fixture",
      publisher: "Test",
      format: "PAPERBACK",
      language: "en",
      pages: 100,
      publishedYear: 2000,
      priceCents: 1000,
      stock: 1,
    },
  });
  for (const [i, [userId, name, status]] of (
    [
      [buyer, "Anna Klein", "DELIVERED"],
      [refunded, "Ben Ott", "REFUNDED"],
    ] as const
  ).entries()) {
    await prisma.user.create({ data: { id: userId, email: `${key}-${i}@example.com`, name } });
    await prisma.order.create({
      data: {
        id: orderIds[i],
        number: `${key}-${i}`,
        userId,
        email: `${key}-${i}@example.com`,
        status,
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 65,
        totalCents: 1000,
        shippingAddress: {},
        items: {
          create: {
            productId,
            title: "Reviewed",
            authorNames: "",
            format: "PAPERBACK",
            isbn,
            unitPriceCents: 1000,
            quantity: 1,
            vatRateBps: 700,
          },
        },
      },
    });
  }
}
