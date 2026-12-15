import {
  mailTransportFor,
  OffMailTransport,
  ResendMailTransport,
  SmtpMailTransport,
} from "./mail-transport.js";

const message = {
  to: "reader@example.test",
  subject: "S",
  html: "<p>H</p>",
  text: "H",
  idempotencyKey: "order-confirmation/o-1",
};
const env = {
  SMTP_HOST: "localhost",
  SMTP_PORT: 1025,
  EMAIL_FROM: "Shelfwise <orders@shelfwise.test>",
};

describe("mail transport", () => {
  it("uses Resend when a key is set (production), SMTP / Mailpit otherwise", () => {
    expect(mailTransportFor({ ...env, RESEND_API_KEY: "re_123" })).toBeInstanceOf(
      ResendMailTransport,
    );
    expect(mailTransportFor({ ...env, RESEND_API_KEY: undefined })).toBeInstanceOf(
      SmtpMailTransport,
    );
  });

  it("sends nothing with EMAIL_OFF, even with a Resend key", async () => {
    const off = mailTransportFor({ ...env, RESEND_API_KEY: "re_123", EMAIL_OFF: true });
    expect(off).toBeInstanceOf(OffMailTransport);
    await expect(off.send(message)).resolves.toBeUndefined();
  });

  it("sends through Resend with the sender and the idempotency key", async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: "e_1" }, error: null });
    const resend = new ResendMailTransport("re_123", env.EMAIL_FROM);
    Object.assign(resend, { resend: { emails: { send } } });
    await resend.send(message);
    expect(send).toHaveBeenCalledWith(
      { from: env.EMAIL_FROM, to: message.to, subject: "S", html: "<p>H</p>", text: "H" },
      { idempotencyKey: "order-confirmation/o-1" },
    );
  });

  it("★ throws when Resend refuses, so the job is retried instead of counted as sent", async () => {
    const send = vi.fn().mockResolvedValue({
      data: null,
      error: { name: "validation_error", message: "domain not verified" },
    });
    const resend = new ResendMailTransport("re_123", env.EMAIL_FROM);
    Object.assign(resend, { resend: { emails: { send } } });
    await expect(resend.send(message)).rejects.toThrow(
      "Resend refused the email (validation_error): domain not verified",
    );
  });
});
