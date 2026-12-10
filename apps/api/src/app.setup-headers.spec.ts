import { API_PREFIX } from "@shelfwise/shared";
import request from "supertest";

import { setup } from "./app.setup.fixture.js";
import { REQUEST_ID_HEADER } from "./common/request-id.js";

describe("configureApp · headers", () => {
  const { server } = setup();

  it("still adds Helmet's headers and the request id", async () => {
    const res = await request(server()).get(`${API_PREFIX}/books`).expect(200);
    expect(res.headers["content-security-policy"]).toContain("script-src 'self'");
    expect(res.headers[REQUEST_ID_HEADER]).toBeDefined();
  });
});
