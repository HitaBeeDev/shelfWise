import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";

/*
 * CHECKLIST 11: every Prisma call that returns rows names its columns with `select`, so a
 * response never carries a column nobody asked for (a future `passwordHash`, an internal
 * flag) and queries fetch only what they use. Parsed with the TypeScript compiler, so
 * formatting and comments can't fool it.
 */

const SRC = fileURLToPath(new URL("..", import.meta.url));

/** Model methods that return rows. count/aggregate/groupBy/*Many writes return none. */
const ROW_METHODS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "create",
  "createManyAndReturn",
  "update",
  "updateManyAndReturn",
  "upsert",
  "delete",
]);

/** `this.prisma.product.findMany(…)` / `tx.review.upsert(…)`: receiver is `<client>.<model>`. */
const CLIENTS = /^(?:this\.prisma|prisma|tx)$/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "generated" ? [] : sourceFiles(path);
    return entry.name.endsWith(".ts") && !entry.name.endsWith(".spec.ts") ? [path] : [];
  });
}

/** `file:line method` for every row-returning Prisma call whose argument lacks `select`. */
export function callsWithoutSelect(fileName: string, text: string): string[] {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ROW_METHODS.has(node.expression.name.text) &&
      ts.isPropertyAccessExpression(node.expression.expression) &&
      CLIENTS.test(node.expression.expression.expression.getText(source))
    ) {
      const arg = node.arguments[0];
      const hasSelect =
        arg !== undefined &&
        ts.isObjectLiteralExpression(arg) &&
        arg.properties.some((p) => p.name !== undefined && p.name.getText(source) === "select");
      if (!hasSelect) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        found.push(`${fileName}:${line + 1} ${node.expression.getText(source)}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe("Prisma select only", () => {
  it("names the columns of every row-returning query in src/", () => {
    const offenders = sourceFiles(SRC).flatMap((file) =>
      callsWithoutSelect(relative(SRC, file), readFileSync(file, "utf8")),
    );
    expect(offenders).toEqual([]);
  });

  it("catches a missing select however the call is written", () => {
    const code = `
      async function f(tx, prisma) {
        await this.prisma.product.findMany({ where: { id } });
        await tx.review.upsert({ where, create, update });
        await prisma.user.findUnique(args);
        await this.prisma.product.findMany({ where, select: { id: true } });
        await this.prisma.product.count({ where });
        await tx.productImage.deleteMany({ where });
        await this.cache.update({ where });
      }`;
    expect(callsWithoutSelect("x.ts", code)).toEqual([
      "x.ts:3 this.prisma.product.findMany",
      "x.ts:4 tx.review.upsert",
      "x.ts:5 prisma.user.findUnique",
    ]);
  });
});
