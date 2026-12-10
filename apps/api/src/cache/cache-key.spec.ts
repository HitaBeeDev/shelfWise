import { z } from "zod";

import { schemaFingerprint } from "./cache-key.js";

describe("schemaFingerprint", () => {
  it("★ changes when a response's shape changes, and only then", () => {
    const v1 = z.object({ slug: z.string(), priceCents: z.number().int() });
    expect(schemaFingerprint(v1)).toBe(
      schemaFingerprint(z.object({ slug: z.string(), priceCents: z.number().int() })),
    );
    expect(schemaFingerprint(v1)).not.toBe(
      schemaFingerprint(v1.extend({ stock: z.number().int() })),
    );
    expect(schemaFingerprint(v1)).not.toBe(
      schemaFingerprint(z.object({ slug: z.string(), priceCents: z.string() })),
    );
    expect(schemaFingerprint(v1)).toMatch(/^[0-9a-f]{10}$/);
  });
});
