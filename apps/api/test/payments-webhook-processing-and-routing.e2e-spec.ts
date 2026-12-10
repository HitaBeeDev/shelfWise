import request from "supertest";

import { setup } from "./payments-webhook.fixture.js";

describe("POST /payments/webhook · processing and routing", () => {
  const fixture = setup();
  const { post, payload, sign } = fixture;

  it("answers 500 when processing fails, so Stripe retries; 204 for a duplicate", async () => {
    fixture.handle.mockRejectedValueOnce(new Error("database down"));
    await post(payload, sign(payload)).expect(500);
    fixture.handle.mockResolvedValueOnce("duplicate");
    await post(payload, sign(payload)).expect(204);
  });

  it("leaves every other JSON route as it was", async () => {
    const res = await request(fixture.app.getHttpServer())
      .post("/api/v1/cart/items")
      .send({ productId: "not-there", quantity: 1 })
      .expect(404);
    expect((res.body as { message: string }).message).toBe("No book with that id.");
  });
});
