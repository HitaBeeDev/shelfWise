import { timingSafeEqual } from "node:crypto";

import { Signer } from "../../../common/signing.js";

/**
 * `{intent}_secret_{HMAC}`, Stripe's format. Nothing is stored: the signature proves the
 * API issued it, so only the browser that got it can confirm the payment.
 */
export class DemoClientSecrets {
  private readonly signer: Signer;

  constructor(secret: string) {
    this.signer = new Signer(secret, "demo-payment-intent");
  }

  for(paymentIntentId: string): string {
    return `${paymentIntentId}_secret_${this.signer.sign(paymentIntentId).slice(0, 32)}`;
  }

  /** Constant-time. */
  verify(clientSecret: string): string | null {
    const match = /^(pi_demo_[0-9a-f]{24})_secret_([0-9a-f]{32})$/.exec(clientSecret);
    if (!match) return null;
    const [, id, signature] = match as unknown as [string, string, string];
    const expected = Buffer.from(this.signer.sign(id).slice(0, 32));
    return timingSafeEqual(expected, Buffer.from(signature)) ? id : null;
  }
}
