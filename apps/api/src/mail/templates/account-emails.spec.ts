import { renderPasswordReset, renderVerifyEmail } from "./account-emails.js";

const token = "tok_9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
const plain = (s: string) => s.replaceAll("<!-- -->", "");

/** ★ The account emails (CHECKLIST 15 / 10.1). */
describe("account emails", () => {
  it("verification: the link with the token, as a button and as text, valid 24 h", async () => {
    const url = `https://shelfwise.example/auth/verify-email?token=${token}`;
    const { subject, html, text } = await renderVerifyEmail({ name: "Ada <b>", url });
    expect(subject).toBe("Confirm your email address");
    expect(html).toContain(`href="${url}"`);
    expect(plain(text)).toContain(url);
    expect(plain(text)).toContain("works for 24 hours");
    expect(html).not.toContain("Ada <b>");
  });

  it("password reset: the link, valid 30 minutes, and what to do if it wasn't you", async () => {
    const url = `https://shelfwise.example/auth/reset-password?token=${token}`;
    const { subject, html, text } = await renderPasswordReset({ name: "Ada", url });
    expect(subject).toBe("Reset your Shelfwise password");
    expect(html).toContain(`href="${url}"`);
    expect(plain(text)).toContain("works for 30 minutes, once");
    expect(plain(text)).toContain("Didn't ask for this?");
  });
});
