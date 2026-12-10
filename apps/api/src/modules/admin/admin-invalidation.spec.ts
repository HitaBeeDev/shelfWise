import { readFileSync } from "node:fs";

/*
 * Explicit invalidation on admin catalog writes: every public method of the admin catalog
 * services that writes (a Prisma create/update/delete/upsert, a raw UPDATE, or
 * the `writeBook` transaction) also calls `this.cache.invalidate(…)`, which drops the Redis
 * entries tagged with what it changed and asks the website to revalidate. The TTL is only
 * the safety net. Fails when a new write forgets it.
 */
const FILES = [
  "admin-books.service.ts",
  "admin-book-editor.service.ts",
  "admin-authors.service.ts",
  "admin-works.service.ts",
].map((name) => new URL(`./catalog/${name}`, import.meta.url));
const WRITES =
  /\.(create|createMany|update|updateMany|delete|deleteMany|upsert)\(|\$executeRaw|this\.writeBook\(/;

/** Public async methods (`  async name(`) and their bodies, up to the next member. */
export function publicMethods(code: string): { name: string; body: string }[] {
  const starts = [...code.matchAll(/^ {2}async (\w+)\(/gm)];
  return starts.map((m, i) => ({
    name: m[1]!,
    body: code.slice(m.index, starts[i + 1]?.index ?? code.length),
  }));
}

describe("admin catalog writes", () => {
  const methods = FILES.flatMap((file) =>
    publicMethods(readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")),
  );

  it("★ every write invalidates the cache", () => {
    const writers = methods.filter((m) => WRITES.test(m.body));
    expect(writers.map((m) => m.name)).toEqual(
      expect.arrayContaining([
        "createBook",
        "updateBook",
        "deactivateBook",
        "createAuthor",
        "updateAuthor",
        "createWork",
      ]),
    );
    const silent = writers.filter((m) => !m.body.includes("this.cache.invalidate("));
    expect(silent.map((m) => m.name)).toEqual([]);
  });

  it("would catch a write that forgets", () => {
    const [m] = publicMethods(
      "  async renameGenre(id: string) {\n    await this.prisma.genre.update({ where: { id }, data: {} });\n  }\n",
    );
    expect(WRITES.test(m!.body) && !m!.body.includes("this.cache.invalidate(")).toBe(true);
  });
});
