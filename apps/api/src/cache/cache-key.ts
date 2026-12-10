import { createHash } from "node:crypto";

import { z } from "zod";

/** Key-sorted, so equal objects always serialize the same. */
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * Part of cache keys: a deploy that changes a response shape starts on new keys, so new
 * code never reads an old-shape entry (response validation would turn it into a 500).
 */
export function schemaFingerprint(schema: z.ZodType): string {
  const json = JSON.stringify(z.toJSONSchema(schema, { io: "output", unrepresentable: "any" }));
  return createHash("sha256").update(json).digest("hex").slice(0, 10);
}

export const hashedKey = (prefix: string, value: unknown) =>
  prefix + createHash("sha256").update(stableJson(value)).digest("hex");
