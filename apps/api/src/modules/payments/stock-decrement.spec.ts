import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * ★ Stock only ever goes down through the conditional update (CHECKLIST 14.3):
 *
 *   UPDATE products SET stock = stock - q … WHERE id = … AND stock >= q
 *
 * Postgres re-reads the row under its lock before applying the WHERE, so two buyers of the
 * last copy can't both match: one gets 1 row, the other 0. Anything else (read the stock,
 * compute, write it back; Prisma's `stock: { decrement }`) can sell a copy twice, or hit
 * the `stock >= 0` CHECK and fail a whole payment instead of taking the sold-out path.
 *
 * These fail when a decrement appears anywhere in src/ outside the reservation, when the
 * reservation loses its `stock >= q` guard, or when it stops checking the row count.
 */
const SRC = new URL("../../", import.meta.url).pathname;
const RESERVATION = "modules/payments/authorized-payment.handler.ts";
/** An SQL decrement, up to the end of its tagged template. */
const SQL_DECREMENT = /stock\s*=\s*stock\s*-[^`]*/gi;
const GUARD = /\bAND\s+stock\s*>=\s*\$\{/i;
const PRISMA_DECREMENT = /stock\s*:\s*\{\s*decrement\b/;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    return name.endsWith(".ts") && !name.endsWith(".spec.ts") ? [path] : [];
  });
}

/** The code without comments, so the docs that quote the rule don't count as code. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

const files = sources(SRC).map((path) => ({
  file: relative(SRC, path),
  code: code(readFileSync(path, "utf8")),
}));

function decrements(source: string): string[] {
  return [...source.matchAll(SQL_DECREMENT)].map((m) => m[0]);
}

describe("stock decrement", () => {
  it("happens only in the reservation, and always guarded by stock >= q", () => {
    const found = files.flatMap(({ file, code }) =>
      decrements(code).map((statement) => ({ file, guarded: GUARD.test(statement) })),
    );
    expect(found).toEqual([{ file: RESERVATION, guarded: true }]);
  });

  it("is never done with Prisma's decrement (no WHERE stock >= q there)", () => {
    expect(files.filter(({ code }) => PRISMA_DECREMENT.test(code)).map((f) => f.file)).toEqual([]);
  });

  it("treats 0 rows as a failure that rolls the reservation back", () => {
    const source = files.find((f) => f.file === RESERVATION)!.code;
    expect(source).toMatch(/const updated = await tx\.\$executeRaw`\s*UPDATE products/);
    expect(source).toMatch(/if \(updated !== 1\)\s*throw/);
  });

  it("would catch an unguarded or Prisma decrement", () => {
    const unguarded =
      "await tx.$executeRaw`UPDATE products SET stock = stock - ${q} WHERE id = ${id}`";
    const guarded =
      "await tx.$executeRaw`UPDATE products SET stock = stock - ${q} WHERE id = ${id} AND stock >= ${q}`";
    expect(decrements(unguarded).map((s) => GUARD.test(s))).toEqual([false]);
    expect(decrements(guarded).map((s) => GUARD.test(s))).toEqual([true]);
    expect(PRISMA_DECREMENT.test("data: { stock: { decrement: 1 } }")).toBe(true);
    // Restocking adds copies back; it isn't a decrement.
    expect(decrements("SET stock = stock + ${q}")).toEqual([]);
  });
});
