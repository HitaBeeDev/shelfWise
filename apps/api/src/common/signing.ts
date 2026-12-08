import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * HMAC-SHA256 for values the API hands out and later trusts again. Each purpose derives its
 * own key from COOKIE_SECRET, so a signature for one purpose is useless for another.
 */
export class Signer {
  private readonly key: Buffer;

  constructor(secret: string, purpose: string) {
    this.key = createHmac("sha256", secret).update(`shelfwise:${purpose}`).digest();
  }

  sign(value: string): string {
    return createHmac("sha256", this.key).update(value).digest("hex");
  }

  /** Constant-time. */
  verify(value: string, signature: string): boolean {
    const expected = Buffer.from(this.sign(value), "hex");
    const given = Buffer.from(signature, "hex");
    return given.length === expected.length && timingSafeEqual(given, expected);
  }
}
