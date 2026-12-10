import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * The webhook is the only proof of payment. The browser comes back from
 * Stripe with `?payment_intent=…&redirect_status=succeeded`, which anyone can type. So:
 *
 * - only the two signed-webhook handlers may move an order to AUTHORIZED or PAID (every
 *   status change goes through `transitionOrder()`, order-status-writes.spec.ts), and
 * - no API code reads Stripe's redirect parameters at all.
 *
 * These fail when a "mark as paid" shortcut appears anywhere else in src/.
 */
const SRC = new URL("../../", import.meta.url).pathname;
const MARKS_PAID = /status:\s*"(AUTHORIZED|PAID)"|status\s*=\s*'(AUTHORIZED|PAID)'/;
/** `transitionOrder(tx, id, from, "AUTHORIZED" | "PAID", …)`, across lines. */
const TRANSITIONS_TO_PAID = /transitionOrder\(\s*[^,]+,\s*[^,]+,\s*[^,]+,\s*"(AUTHORIZED|PAID)"/g;
const REDIRECT_PARAMS = /redirect_status|payment_intent_client_secret/;
const ALLOWED = new Map([
  ["modules/payments/authorized-payment.handler.ts", "AUTHORIZED"],
  ["modules/payments/captured-payment.handler.ts", "PAID"],
]);
/**
 * Files that only *show* an AUTHORIZED / PAID status, never write one: each is pure
 * (no Prisma, no SQL), which the last check below holds them to.
 */
const DISPLAY_ONLY = new Set(["modules/orders/order-view.ts", "modules/orders/order-history.ts"]);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    // Specs and their fixtures are test code, never built or shipped.
    return name.endsWith(".ts") && !/\.(spec|fixture)\.ts$/.test(name) ? [path] : [];
  });
}

const files = sources(SRC).map((path) => ({
  file: relative(SRC, path),
  lines: readFileSync(path, "utf8").split("\n"),
}));

describe("proof of payment", () => {
  it("lets only the signed-webhook handlers mark an order AUTHORIZED or PAID", () => {
    const writers = files.flatMap(({ file, lines }) =>
      lines.flatMap((line, i) => {
        const match = MARKS_PAID.exec(line);
        if (!match || line.trim().startsWith("*") || line.trim().startsWith("//")) return [];
        if (DISPLAY_ONLY.has(file)) return [];
        return ALLOWED.get(file) === (match[1] ?? match[2])
          ? []
          : [`${file}:${i + 1}: ${line.trim()}`];
      }),
    );
    expect(writers).toEqual([]);
  });

  it("lets only those handlers call transitionOrder() into AUTHORIZED or PAID", () => {
    const calls = files.flatMap(({ file, lines }) =>
      [...lines.join("\n").matchAll(TRANSITIONS_TO_PAID)].map((m) => [file, m[1]]),
    );
    // Exactly one each, where the signed webhooks are handled.
    expect(calls.sort()).toEqual([...ALLOWED].sort());
  });

  it("keeps the display-only files away from the database", () => {
    for (const file of DISPLAY_ONLY) {
      const source = files.find((f) => f.file === file)!.lines.join("\n");
      expect(source).not.toMatch(/prisma|\$executeRaw|\$queryRaw|\btx\./i);
    }
  });

  it("never reads Stripe's redirect parameters", () => {
    const readers = files.flatMap(({ file, lines }) =>
      lines.flatMap((line, i) =>
        REDIRECT_PARAMS.test(line) && !line.trim().startsWith("*") && !line.trim().startsWith("//")
          ? [`${file}:${i + 1}`]
          : [],
      ),
    );
    expect(readers).toEqual([]);
  });

  it("would catch a shortcut", () => {
    expect(MARKS_PAID.test('data: { status: "PAID" },')).toBe(true);
    expect(MARKS_PAID.test("UPDATE orders SET status = 'AUTHORIZED'")).toBe(true);
    expect(MARKS_PAID.test('where: { status: "PENDING" }')).toBe(false);
    expect(REDIRECT_PARAMS.test("const s = query.redirect_status;")).toBe(true);
    const planted = 'await transitionOrder(\n  tx,\n  orderId,\n  "PENDING",\n  "PAID",\n);';
    expect([...planted.matchAll(TRANSITIONS_TO_PAID)].map((m) => m[1])).toEqual(["PAID"]);
  });
});
