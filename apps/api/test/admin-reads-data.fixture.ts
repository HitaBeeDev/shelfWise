import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    workId,
    book,
    isbn,
    oldBook,
    customer,
    quietCustomer,
    admin,
    order,
    hoursAgo,
    orders,
  }: {
    genreId: string;
    tag: string;
    workId: `${string}-${string}-${string}-${string}-${string}`;
    book: `${string}-${string}-${string}-${string}-${string}`;
    isbn: string;
    oldBook: `${string}-${string}-${string}-${string}-${string}`;
    customer: `${string}-${string}-${string}-${string}-${string}`;
    quietCustomer: `${string}-${string}-${string}-${string}-${string}`;
    admin: `${string}-${string}-${string}-${string}-${string}`;
    order: (
      name: string,
      status:
        | "PENDING"
        | "AUTHORIZED"
        | "PAID"
        | "FULFILLED"
        | "SHIPPED"
        | "DELIVERED"
        | "CANCELLED"
        | "EXPIRED"
        | "REFUNDED",
      createdAt: Date,
      totalCents: number,
      item: { productId: string; quantity: number; unitPriceCents: number },
      userId?: string | null,
    ) => Promise<void>;
    hoursAgo: (h: number) => Date;
    orders: Record<string, string>;
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `admin-reads-${tag}`, name: "T" } });
  await prisma.work.create({ data: { id: workId, title: "W" } });
  const product = (id: string, title: string, extra: object) =>
    prisma.product.create({
      data: {
        id,
        slug: `admin-reads-${tag}-${id.slice(0, 4)}`,
        isbn: id === book ? isbn : testIsbn(),
        workId,
        genreId,
        title,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1000,
        ...extra,
      },
    });
  await product(book, `Admin reads ${tag}`, { stock: 2, lowStockThreshold: 5 });
  await product(oldBook, `Admin reads ${tag} old`, { stock: 0, isActive: false });
  await prisma.user.createMany({
    data: [
      { id: customer, email: `admin-reads-${tag}-a@example.test`, name: `Reader ${tag}` },
      { id: quietCustomer, email: `admin-reads-${tag}-b@example.test`, name: `Quiet ${tag}` },
      {
        id: admin,
        email: `admin-reads-${tag}-c@example.test`,
        name: `Admin ${tag}`,
        role: "ADMIN",
      },
    ],
  });

  const p = (quantity: number) => ({ productId: book, quantity, unitPriceCents: 1000 });
  const q = (quantity: number) => ({ productId: oldBook, quantity, unitPriceCents: 500 });
  await order("today", "PAID", hoursAgo(1), 3000, p(2), customer);
  await order("justAfterMidnight", "PAID", hoursAgo(11.5), 500, q(1));
  await order("threeDaysAgo", "DELIVERED", hoursAgo(72), 2000, p(1), customer);
  await order("twentyDaysAgo", "PAID", hoursAgo(20 * 24), 1000, q(1));
  await order("refunded", "REFUNDED", hoursAgo(48), 5000, p(1), customer);
  await order("authorised", "AUTHORIZED", hoursAgo(1), 4000, p(3));
  await order("fortyDaysAgo", "PAID", hoursAgo(40 * 24), 9999, p(1));
  await prisma.orderStatusEvent.create({
    data: { orderId: orders.twentyDaysAgo!, status: "PAID", at: hoursAgo(0.5) },
  });
}
