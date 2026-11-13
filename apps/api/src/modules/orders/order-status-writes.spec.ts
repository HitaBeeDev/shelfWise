import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * ★ One way to change an order's status (CHECKLIST 14.4): `transitionOrder()`, which
 * checks `canTransition()` and records the event. These fail when any other code in src/
 * writes `orders.status`: a Prisma update/upsert whose `data` sets `status`, raw SQL
 * `UPDATE orders SET … status`, or an order created in anything but PENDING outside
 * checkout.
 */
const SRC = new URL("../../", import.meta.url).pathname;
const WRITER = "modules/orders/transition-order.ts";
const CHECKOUT = "modules/orders/checkout.service.ts";

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    return name.endsWith(".ts") && !name.endsWith(".spec.ts") ? [path] : [];
  });
}

/** The code without comments, so docs quoting the rule don't count. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

/** The text from `open` (a "(" or "{" at `start`) to its matching close. */
function balanced(text: string, start: number): string {
  const open = text[start]!;
  const close = open === "(" ? ")" : "}";
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === open) depth++;
    else if (text[i] === close && --depth === 0) return text.slice(start, i + 1);
  }
  return text.slice(start);
}

/** The `data: { … }` objects inside each `order.<method>(…)` call. */
function orderCallData(source: string, methods: string): string[] {
  const calls = [...source.matchAll(new RegExp(`\\border\\.(?:${methods})\\(`, "g"))];
  return calls.flatMap((m) => {
    const args = balanced(source, m.index + m[0].length - 1);
    return [...args.matchAll(/\b(?:data|update|create)\s*:\s*\{/g)].map((d) =>
      balanced(args, d.index + d[0].length - 1),
    );
  });
}

const SETS_STATUS = /\bstatus\s*:/;
const SQL_STATUS_WRITE = /UPDATE\s+"?orders"?\s+SET[^`;]*\bstatus\s*=/i;

const files = sources(SRC).map((path) => ({
  file: relative(SRC, path),
  code: code(readFileSync(path, "utf8")),
}));

function statusWriters(source: { file: string; code: string }[]): string[] {
  return source.flatMap(({ file, code }) => {
    if (file === WRITER) return [];
    const updates = orderCallData(code, "update|updateMany|upsert").filter((d) =>
      SETS_STATUS.test(d),
    );
    const creates = orderCallData(code, "create|createMany").filter(
      (d) => SETS_STATUS.test(d) && !(file === CHECKOUT && /\bstatus\s*:\s*"PENDING"/.test(d)),
    );
    const sql = SQL_STATUS_WRITE.test(code) ? ["SQL"] : [];
    return [...updates, ...creates, ...sql].map((what) => `${file}: ${what.slice(0, 80)}`);
  });
}

describe("order status writes", () => {
  it("go through transitionOrder() only", () => {
    expect(statusWriters(files)).toEqual([]);
  });

  it("and transitionOrder() really checks canTransition() and records the event", () => {
    const writer = files.find((f) => f.file === WRITER)!.code;
    expect(writer).toMatch(/if \(!canTransition\(from, to\)\) throw/);
    expect(writer).toMatch(/where: \{ id: orderId, status: from \}/);
    expect(writer).toMatch(/orderStatusEvent\.create/);
  });

  it("would catch a status written any other way", () => {
    const planted = (code: string) => statusWriters([{ file: "x.ts", code }]);
    expect(
      planted('await tx.order.update({ where: { id }, data: { status: "PAID" } })'),
    ).toHaveLength(1);
    expect(
      planted(`await this.prisma.order.updateMany({
        where: { id, status: "PENDING" },
        data: { cancelReason: "ADMIN", status: "CANCELLED" },
      })`),
    ).toHaveLength(1);
    expect(
      planted("await tx.$executeRaw`UPDATE orders SET status = 'SHIPPED' WHERE id = ${id}`"),
    ).toEqual(["x.ts: SQL"]);
    expect(planted('await tx.order.create({ data: { number, status: "PAID" } })')).toHaveLength(1);
    // A filter on status, or another field, is not a write.
    expect(
      planted(
        'await tx.order.updateMany({ where: { status: "AUTHORIZED" }, data: { captureFlaggedAt: now } })',
      ),
    ).toEqual([]);
  });
});
