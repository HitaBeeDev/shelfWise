import { EmailJobs } from "../src/mail/email.jobs.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { EMAIL_JOBS } from "../src/queues/email-job.js";
import { MAILPIT } from "./mailpit-message.fixture.js";
import { setup } from "./order-confirmation-email.fixture.js";

describe("order confirmation email (Redis, Mailpit) · confirmation delivery", () => {
  const fixture = setup();
  const { orderIn, userId, mailTo, tag } = fixture;

  it("★ arrives for a paid order, with the order, the VAT line and a link to the order page", async () => {
    const { id, email, number } = await orderIn("PAID", userId);
    await fixture.app.get(EmailQueue).enqueue(EMAIL_JOBS.orderConfirmation, id);

    const mail = await mailTo(email);
    expect(mail).not.toBeNull();
    expect(mail!.Subject).toBe(`Your Shelfwise order ${number} is confirmed`);
    expect(mail!.From).toEqual({ Address: "orders@shelfwise.test", Name: "Shelfwise" });
    expect(mail!.To.map((t) => t.Address)).toEqual([email]);
    expect(mail!.Text).toContain(`Kafka am Strand ${tag}`);
    expect(mail!.Text).toMatch(/darin enthalten 7% MwSt\.\s+1,96\s€/);
    expect(mail!.HTML).toContain(`href="http://localhost:3000/account/orders/${number}"`);
  });

  it("gives a guest the email without a link to an account page they don't have", async () => {
    const { id, email } = await orderIn("PAID", null);
    await fixture.app.get(EmailQueue).enqueue(EMAIL_JOBS.orderConfirmation, id);
    const mail = await mailTo(email);
    expect(mail).not.toBeNull();
    expect(mail!.HTML).not.toContain("/account/orders");
  });

  it("is sent once, however often the job is queued", async () => {
    const { id, email } = await orderIn("PAID", null);
    const queue = fixture.app.get(EmailQueue);
    await queue.enqueue(EMAIL_JOBS.orderConfirmation, id);
    await queue.enqueue(EMAIL_JOBS.orderConfirmation, id); // same job id: ignored
    expect(await mailTo(email)).not.toBeNull();
    await new Promise((r) => setTimeout(r, 1_000));
    const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    expect(((await res.json()) as { messages: unknown[] }).messages).toHaveLength(1);
  });

  it("isn't sent when the order was refunded before the job ran", async () => {
    const { id, email } = await orderIn("REFUNDED", null);
    expect(
      await fixture.app
        .get(EmailJobs)
        .run({ name: EMAIL_JOBS.orderConfirmation, data: { orderId: id } }),
    ).toBe("skipped: nothing to send");
    expect(await mailTo(email, 1_000)).toBeNull();
  });
});
