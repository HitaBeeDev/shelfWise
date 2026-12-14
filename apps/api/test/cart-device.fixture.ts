import { cartSchema, COOKIES } from "@shelfwise/shared";
import type request from "supertest";
import type { Response } from "supertest";

/** A browser's cookie jar for the API's host: what it set, sent back where it applies. */
export class Device {
  constructor(
    private readonly api: () => ReturnType<typeof request>,
    private readonly tokenFor: (name: string) => Promise<string>,
  ) {}

  private cart?: string;
  accessToken?: string;

  private remember(res: Response) {
    for (const line of [res.headers["set-cookie"] ?? []].flat<(string | string[])[]>()) {
      const [pair] = line.split(";");
      const [name, value] = pair!.split("=");
      if (name !== COOKIES.guestCart) continue;
      this.cart = value ? pair : undefined; // an empty value is the API clearing it
    }
    return res;
  }

  get guestCookie() {
    return this.cart;
  }

  private send(req: request.Test) {
    if (this.cart) req.set("Cookie", this.cart);
    if (this.accessToken) req.set("Authorization", `Bearer ${this.accessToken}`);
    return req;
  }

  async cartLines(): Promise<Record<string, number>> {
    const res = this.remember(await this.send(this.api().get("/api/v1/cart")).expect(200));
    const cart = cartSchema.parse(res.body);
    return Object.fromEntries(cart.items.map((i) => [i.product.id, i.quantity]));
  }

  async add(productId: string, quantity: number) {
    this.remember(
      await this.send(this.api().post("/api/v1/cart/items"))
        .send({ productId, quantity })
        .expect(200),
    );
  }

  /** Creates the account the first time, so "login" and a new account are the same call. */
  async signIn(name: string) {
    this.accessToken = await this.tokenFor(name);
  }
}
