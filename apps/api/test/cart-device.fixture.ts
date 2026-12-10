import { authResponseSchema, cartSchema, COOKIES } from "@shelfwise/shared";
import type request from "supertest";
import type { Response } from "supertest";

/** A browser's cookie jar for the API's host: what it set, sent back where it applies. */
export class Device {
  constructor(
    private readonly api: () => ReturnType<typeof request>,
    private readonly email: (name: string) => string,
    private readonly password: string,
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

  async register(name: string) {
    const res = await this.api()
      .post("/api/v1/auth/register")
      .send({ email: this.email(name), password: this.password, name: "Merge Tester" })
      .expect(201);
    this.accessToken = authResponseSchema.parse(res.body).accessToken;
  }

  async login(name: string) {
    const res = await this.api()
      .post("/api/v1/auth/login")
      .send({ email: this.email(name), password: this.password })
      .expect(200);
    this.accessToken = authResponseSchema.parse(res.body).accessToken;
  }
}
