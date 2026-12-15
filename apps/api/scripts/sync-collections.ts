/**
 * The homepage collections as written in prisma/seed/collections.ts (docs/DECISIONS.md
 * D11). Most of their books are contemporary books from Open Library, not in the seed's
 * own catalog, so this:
 *   1. finds each listed ISBN in the shop, and saves the missing ones from Open Library
 *      through the live catalog (the same quality rules as browsing; a few requests, at
 *      the shared rate limit). One that fails the rules is reported and left out;
 *   2. replaces each listed collection's books, in order, with their notes (creating the
 *      collection if it's missing), through CollectionEditor, which clears the caches.
 *
 * Collections not in the file are left alone. Run it on purpose, not on a schedule:
 *   pnpm collections:sync        (from the repo root: builds the API first)
 *
 * When: after `pnpm db:reset` (the seed can only link books it has), or after editing the
 * lists. Plain Node (type stripping) against the compiled API in dist/, like reembed.ts.
 * `--if-empty` (each Vercel build, vercel-build.sh) skips once any collection has a book.
 */
import { COLLECTIONS } from "../prisma/seed/collections.ts";
import { fromDist } from "./support/dist.ts";

type Serverless = typeof import("../src/serverless.ts");
if (process.env.VERCEL)
  (await fromDist<Serverless>("serverless.js")).applyVercelDefaults(process.env);
const ifEmpty = process.argv.includes("--if-empty");

const { NestFactory } = await import("@nestjs/core");
const { AppModule } = await fromDist<typeof import("../src/app.module.ts")>("app.module.js");
const { PrismaService } = await fromDist<typeof import("../src/prisma/prisma.service.ts")>(
  "prisma/prisma.service.js",
);
const { CollectionEditor } = await fromDist<
  typeof import("../src/modules/products/collections/collection-editor.service.ts")
>("modules/products/collections/collection-editor.service.js");
const { OpenLibraryProvider } = await fromDist<
  typeof import("../src/modules/open-library/open-library.provider.ts")
>("modules/open-library/open-library.provider.js");
const { LiveCatalogService } = await fromDist<
  typeof import("../src/modules/open-library/live-catalog.service.ts")
>("modules/open-library/live-catalog.service.js");

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
try {
  const prisma = app.get(PrismaService);
  const collections = app.get(CollectionEditor);
  const provider = app.get(OpenLibraryProvider);
  const live = app.get(LiveCatalogService);
  if (ifEmpty && (await prisma.collectionItem.count()) > 0) {
    console.log("Collections already have books: left alone.");
    await app.close();
    process.exit(0);
  }

  const isbns = [...new Set(COLLECTIONS.flatMap((c) => c.books.map((b) => b.isbn)))];
  const inShop = async () =>
    new Map(
      (
        await prisma.product.findMany({
          where: { isbn: { in: isbns }, isActive: true },
          select: { id: true, isbn: true },
        })
      ).map((p) => [p.isbn, p.id]),
    );
  let ids = await inShop();
  const missing = isbns.filter((isbn) => !ids.has(isbn));
  if (missing.length > 0) {
    console.log(`${missing.length} book(s) not in the shop yet: asking Open Library…`);
    for (const isbn of missing) {
      const book = await provider.byIsbn(isbn);
      if (book) await live.save([book]);
      else console.warn(`  ${isbn}: not a sellable print edition on Open Library, left out`);
    }
    ids = await inShop();
  }

  const existing = await prisma.collection.findMany({ select: { id: true, slug: true } });
  for (const c of COLLECTIONS) {
    const input = {
      kind: c.kind,
      title: c.title,
      slug: c.slug,
      description: c.description,
      startsOn: c.startsOn ?? "",
      endsOn: c.endsOn ?? "",
      books: c.books.flatMap((b) => {
        const productId = ids.get(b.isbn);
        return productId ? [{ productId, note: b.note ?? "" }] : [];
      }),
    };
    const id = existing.find((e) => e.slug === c.slug)?.id;
    if (id) await collections.update(id, input);
    else await collections.create(input);
    console.log(`${c.slug}: ${input.books.length} of ${c.books.length} books`);
  }
} catch (error) {
  console.error("Collection sync failed:", error);
  process.exitCode = 1;
} finally {
  await app.close();
}
