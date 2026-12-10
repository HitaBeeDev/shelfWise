import request from "supertest";

import { EmailJobs } from "../src/mail/email.jobs.js";
import { EMAIL_JOBS } from "../src/queues/email-job.js";
import { setup } from "./order-shipped-email.fixture.js";

describe("order shipped email (Redis, Mailpit) · shipment delivery", () => {
  const fixture = setup();
  const { orderIn, userId, mailTo, tag } = fixture;

  it("★ reaches the customer when the admin ships, with the tracking number", async () => {
    const { id, email, number } = await orderIn("FULFILLED", userId);
    await request(fixture.app.getHttpServer())
      .patch(`/api/v1/admin/orders/${id}/status`)
      .send({ action: "SHIP", trackingNumber: "00340434161094042557" })
      .expect(200);

    const mail = await mailTo(email);
    expect(mail).not.toBeNull();
    expect(mail!.Subject).toBe(`Your Shelfwise order ${number} is on its way`);
    expect(mail!.To.map((t) => t.Address)).toEqual([email]);
    expect(mail!.Text).toContain("00340434161094042557");
    expect(mail!.Text).toContain(`1 × Shipped ${tag} (Paperback)`);
    expect(mail!.HTML).toContain(`/account/orders/${number}`);
  });

  it("isn't sent when the order was delivered or refunded before the job ran", async () => {
    for (const status of ["DELIVERED", "REFUNDED"] as const) {
      const { id, email } = await orderIn(status, null);
      expect(
        await fixture.app
          .get(EmailJobs)
          .run({ name: EMAIL_JOBS.orderShipped, data: { orderId: id } }),
      ).toBe("skipped: nothing to send");
      expect(await mailTo(email, 500)).toBeNull();
    }
  });
});
