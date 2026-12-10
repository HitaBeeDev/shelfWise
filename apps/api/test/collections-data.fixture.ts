import { randomUUID } from "node:crypto";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

export async function seedTestData(
  prisma: PrismaService,
  {
    genreId,
    tag,
    works,
    adminId,
    books,
  }: {
    genreId: `${string}-${string}-${string}-${string}-${string}`;
    tag: string;
    works: `${string}-${string}-${string}-${string}-${string}`[];
    adminId: `${string}-${string}-${string}-${string}-${string}`;
    books: { id: string; slug: string }[];
  },
): Promise<void> {
  await prisma.genre.create({ data: { id: genreId, slug: `col-${tag}`, name: "T" } });
  await prisma.work.create({
    data: {
      id: works[0]!,
      title: "Winner",
      awards: [
        { name: "Prize A", result: "nominated", year: 2001 },
        { name: "Prize B", result: "won", year: 2002 },
      ],
    },
  });
  await prisma.work.create({
    data: {
      id: works[1]!,
      title: "Nominee",
      awards: [{ name: "Prize A", result: "nominated", year: 2003 }],
    },
  });
  await prisma.user.create({
    data: { id: adminId, email: `col-${tag}@example.test`, name: "Staff", role: "ADMIN" },
  });
  for (let i = 0; i < 4; i++) {
    const id = randomUUID();
    const slug = `col-${tag}-${i}`;
    await prisma.product.create({
      data: {
        id,
        slug,
        isbn: testIsbn(),
        workId: works[i % 2]!,
        genreId,
        title: `Shelf ${tag} ${i}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: 3,
        isActive: i !== 3, // the last one is withdrawn
        createdAt: new Date(Date.now() + i * 1000),
      },
    });
    books.push({ id, slug });
  }
}
