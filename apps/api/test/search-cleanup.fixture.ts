import type { PrismaService } from "../src/prisma/prisma.service.js";

export async function clearTestData(
  prisma: PrismaService,
  tag: string,
  ids: Record<string, string>,
  works: string[],
  authorId: string,
  genreId: string,
): Promise<void> {
  await prisma.searchLog.deleteMany({ where: { query: { contains: tag } } });
  await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
  await prisma.work.deleteMany({ where: { id: { in: works } } });
  await prisma.author.deleteMany({ where: { id: authorId } });
  await prisma.genre.deleteMany({ where: { id: genreId } });
}
