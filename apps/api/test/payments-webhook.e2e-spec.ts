import { setup } from "./payments-webhook.fixture.js";

describe("POST /payments/webhook · stripe signature", () => {
  const { post, payload, sign, handled, SECRET } = setup();

  it("accepts an event signed by Stripe and hands it on (204)", async () => {
    await post(payload, sign(payload)).expect(204);
    expect(handled).toEqual(["evt_e2e_1"]);
  });

  it("verifies the raw bytes: the same JSON with other whitespace is refused", async () => {
    const pretty = JSON.stringify(JSON.parse(payload), null, 2);
    await post(pretty, sign(payload)).expect(400);
    expect(handled).toEqual([]);
  });

  it("refuses a forged, missing or stale signature, and never handles the event", async () => {
    await post(payload, sign(payload, "whsec_attacker")).expect(400);
    await post(payload).expect(400);
    await post(payload, "t=1,v1=0000").expect(400);
    const tenMinutesAgo = Math.floor(Date.now() / 1000) - 600;
    await post(payload, sign(payload, SECRET, tenMinutesAgo)).expect(400);
    const forgedOrder = payload.replace("o1", "o2"); // signed body edited in transit
    await post(forgedOrder, sign(payload)).expect(400);
    expect(handled).toEqual([]);
  });
});
