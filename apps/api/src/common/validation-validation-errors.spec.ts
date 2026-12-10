import request from "supertest";

import { detailsOf, setup } from "./validation.fixture.js";

describe("request validation · validation errors", () => {
  const fixture = setup();

  it("answers 400 in the contract's error shape, with the form's own messages", async () => {
    const res = await request(fixture.app.getHttpServer())
      .post("/probe/register")
      .send({ email: "not-an-email", password: "short" })
      .expect(400);
    expect(res.body).toEqual({
      statusCode: 400,
      error: "Bad Request",
      message: "Some fields need attention.",
      details: {
        fieldErrors: {
          email: ["Enter an email address like name@example.com."],
          password: ["Use at least 8 characters."],
          name: ["This field is required."],
        },
      },
    });
  });

  it("keys nested field errors by dot path, as React Hook Form names the field", async () => {
    const res = await request(fixture.app.getHttpServer())
      .post("/probe/checkout")
      .send({
        email: "ada@example.com",
        shippingMethod: "STANDARD",
        shippingAddress: {
          fullName: "Ada",
          line1: "Main St 1",
          postalCode: " ",
          city: "Berlin",
          country: "fr",
        },
      })
      .expect(400);
    const { fieldErrors } = detailsOf(res);
    expect(fieldErrors["shippingAddress.postalCode"]).toEqual(["Enter the postal code"]);
    // A message written on the schema wins over the plain defaults.
    expect(fieldErrors["shippingAddress.country"]).toEqual([
      "Choose Germany, Austria or Switzerland: we only ship there",
    ]);
  });

  it("puts a non-object body in formErrors", async () => {
    const res = await request(fixture.app.getHttpServer())
      .post("/probe/register")
      .set("content-type", "application/json")
      .send("[]")
      .expect(400);
    expect(detailsOf(res)).toEqual({ fieldErrors: {}, formErrors: ["Please check this value."] });
  });
});
