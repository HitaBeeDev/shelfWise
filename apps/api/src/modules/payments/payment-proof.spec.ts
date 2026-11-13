import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * ★ The webhook is the only proof of payment (CHECKLIST 14.2). The browser comes back from
 * Stripe with `?payment_intent=…&redirect_status=succeeded`, which anyone can type. So:
 *
 * - only the two signed-webhook handlers may move an order to AUTHORIZED or PAID, and
 * - no API code reads Stripe's redirect parameters at all.
 *
 * These fail when a "mark as paid" shortcut appears anywhere else in src/.
 */
const SRC = new URL("../../", import.meta.url).pathname;
const MARKS_PAID = /status:\s*"(AUTHORIZED|PAID)"|status\s*=\s*'(AUTHORIZED|PAID)'/;
const REDIRECT_PARAMS = /redirect_status|payment_intent_client_secret/;
const ALLOWED = new Map([
  ["modules/payments/authorized-payment.handler.ts", "AUTHORIZED"],
  ["modules/payments/captured-payment.handler.ts", "PAID"],
]);
/**
 * Files that only *show* an AUTHORIZED / PAID status, never write one: each is pure
 * (no Prisma, no SQL), which the last check below holds them to.
 */
const DISPLAY_ONLY = new Set(["modules/orders/order-view.ts"]);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    return name.endsWith(".ts") && !name.endsWith(".spec.ts") ? [path] : [];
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
    // And the allowed ones really are where the transitions happen.
    for (const [file, status] of ALLOWED) {
      const source = files.find((f) => f.file === file)!.lines.join("\n");
      expect(source).toContain(`status: "${status}"`);
    }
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
  });
});
