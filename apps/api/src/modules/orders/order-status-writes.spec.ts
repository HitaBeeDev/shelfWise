import { readFileSync } from "node:fs";
import { relative } from "node:path";

import { code, orderCallData, sources } from "./source-scan.fixture.js";

/*
 * One way to change an order's status: `transitionOrder()`, which
 * checks `canTransition()` and records the event. These fail when any other code in src/
 * writes `orders.status`: a Prisma update/upsert whose `data` sets `status`, raw SQL
 * `UPDATE orders SET … status`, or an order created in anything but PENDING outside
 * checkout.
 */
const SRC = new URL("../../", import.meta.url).pathname;
const WRITER = "modules/orders/transition-order.ts";
const CHECKOUT = "modules/orders/checkout/pending-order.ts";
/** A demo visitor's order history is written as it would have ended up. */
const DEMO_HISTORY = "modules/demo/data/seed-orders.ts";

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
      (d) =>
        SETS_STATUS.test(d) &&
        !(file === CHECKOUT && /\bstatus\s*:\s*"PENDING"/.test(d)) &&
        !(file === DEMO_HISTORY && /\bisDemo\s*:\s*true/.test(d)),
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
