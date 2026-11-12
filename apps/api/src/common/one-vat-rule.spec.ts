import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * ★ One VAT rule (CHECKLIST 14.1): `vatFromGross()` in packages/shared is the only place
 * VAT is computed. A second formula (in the API, the web app or the seed) could disagree
 * with it by a cent on an invoice, so this test fails when VAT-style arithmetic appears
 * anywhere else: dividing by 107 / 1.07, multiplying by 0.07, or 10 700 basis points.
 */
const VAT_MATH = /(?:\/\s*1?\.?07\b|\/\s*107\b|\b0?\.07\s*\*|\*\s*0?\.07\b|\b10_?700\b|\b1\.07\b)/;
const ROOT = new URL("../../../../", import.meta.url).pathname;
const DIRS = ["apps/api/src", "apps/api/prisma/seed", "apps/web/src", "packages/shared/src"];
const THE_RULE = "packages/shared/src/schemas/checkout.ts";

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return ["generated", "node_modules"].includes(name) ? [] : sources(path);
    }
    return /\.(ts|tsx)$/.test(name) && !/\.(spec|test)\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("one VAT rule", () => {
  it("computes VAT only in vatFromGross()", () => {
    const offenders = DIRS.flatMap((dir) => sources(join(ROOT, dir)))
      .map((file) => relative(ROOT, file))
      .filter((file) => file !== THE_RULE)
      .flatMap((file) =>
        readFileSync(join(ROOT, file), "utf8")
          .split("\n")
          .flatMap((line, i) =>
            VAT_MATH.test(line) && !line.trim().startsWith("*") && !line.trim().startsWith("//")
              ? [`${file}:${i + 1}: ${line.trim()}`]
              : [],
          ),
      );
    expect(offenders).toEqual([]);
  });

  it("would catch the usual ways of writing it", () => {
    for (const line of [
      "const vat = Math.round(gross * 7 / 107);",
      "const net = gross / 1.07;",
      "const vat = price * 0.07;",
      "const vat = (g * 700) / 10_700;",
    ]) {
      expect(VAT_MATH.test(line), line).toBe(true);
    }
    for (const line of ["const isbn = '9781070000000';", "pages: 107,", "rating 4.07"]) {
      expect(VAT_MATH.test(line), line).toBe(false);
    }
  });
});
