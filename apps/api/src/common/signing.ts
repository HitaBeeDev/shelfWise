import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Keyed signatures for values the API hands out and later has to trust again: the demo
 * provider's PaymentIntent client secrets, the invoice link in the order email, saved
 * payment method fingerprints. One key per purpose, derived from COOKIE_SECRET (so a
 * signature for one purpose is useless for another), HMAC-SHA256, hex.
 */
export class Signer {
  private readonly key: Buffer;

  constructor(secret: string, purpose: string) {
    this.key = createHmac("sha256", secret).update(`shelfwise:${purpose}`).digest();
  }

  sign(value: string): string {
    return createHmac("sha256", this.key).update(value).digest("hex");
  }

  /** Constant-time comparison, so the check leaks nothing about the right signature. */
  verify(value: string, signature: string): boolean {
    const expected = Buffer.from(this.sign(value), "hex");
    const given = Buffer.from(signature, "hex");
    return given.length === expected.length && timingSafeEqual(given, expected);
  }
}
