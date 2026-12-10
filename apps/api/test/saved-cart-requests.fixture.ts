import { cartSchema } from "@shelfwise/shared";
import request, { type Response } from "supertest";

export function savedCartRequests(api: () => ReturnType<typeof request>, carts: string[]) {
  const withCookie = <T extends request.Test>(req: T, cookie?: string) =>
    cookie ? req.set("Cookie", cookie) : req;
  /** A guest cart holding these books, and its cookie. */
  const guestWith = async (lines: [string, number][]) => {
    const res = await api().get("/api/v1/cart").expect(200);
    carts.push((res.body as { id: string }).id);
    const cookie = String(res.headers["set-cookie"]).split(";")[0]!;
    for (const [productId, quantity] of lines) {
      await api()
        .post("/api/v1/cart/items")
        .set("Cookie", cookie)
        .send({ productId, quantity })
        .expect(200);
    }
    return cookie;
  };
  const cart = async (cookie?: string) =>
    cartSchema.parse((await withCookie(api().get("/api/v1/cart"), cookie).expect(200)).body);
  const lineId = async (productId: string, cookie?: string) => {
    const c = await cart(cookie);
    return [...c.items, ...c.saved].find((i) => i.product.id === productId)!.id;
  };
  /** PATCH the line of this book (in the cart or saved), expecting `status`. */
  const patch = async (
    status: number,
    productId: string,
    body: object,
    cookie?: string,
  ): Promise<Response> =>
    withCookie(api().patch(`/api/v1/cart/items/${await lineId(productId, cookie)}`), cookie)
      .send(body)
      .expect(status);

  return { withCookie, guestWith, cart, lineId, patch };
}
