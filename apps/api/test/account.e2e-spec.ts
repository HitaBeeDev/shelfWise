import { setup } from "./account.fixture.js";

describe("account settings (database) · profile", () => {
  const fixture = setup();
  const { api, withPassword } = fixture;

  it("all of it needs a signed-in user", async () => {
    await api().patch("/api/v1/account/profile").send({ name: "X" }).expect(401);
    await api().post("/api/v1/account/password").send({ newPassword: "whatever-123" }).expect(401);
    await api().delete("/api/v1/account").send({ confirm: "DELETE" }).expect(401);
  });

  it("changes the name and answers with the updated profile", async () => {
    fixture.signedIn = withPassword;
    const res = await api()
      .patch("/api/v1/account/profile")
      .send({ name: "  Ann Lee " })
      .expect(200);
    expect(res.body).toMatchObject({ id: withPassword, name: "Ann Lee", hasPassword: true });
    await api().patch("/api/v1/account/profile").send({ name: "" }).expect(400);
  });
});
