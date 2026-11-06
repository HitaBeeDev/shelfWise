import { Controller, Get, INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { applySecurityHeaders } from "./security.js";
import { setupSwagger } from "./swagger.js";

@Controller("probe")
class ProbeController {
  @Get()
  get() {
    return { ok: true };
  }
}

/** `script-src 'self'` → `["'self'"]`. */
function directive(csp: string, name: string): string[] {
  const entry = csp.split(";").find((d) => d.trim().startsWith(`${name} `));
  return entry?.trim().split(/\s+/).slice(1) ?? [];
}

describe("security headers", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ controllers: [ProbeController] }).compile();
    app = moduleRef.createNestApplication();
    // Same order as main.ts.
    applySecurityHeaders(app);
    setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(["/probe", "/docs", "/docs/json", "/docs/swagger-ui-init.js"])(
    "%s gets Helmet's strict CSP and headers",
    async (path) => {
      const res = await request(app.getHttpServer()).get(path).expect(200);
      const csp = res.headers["content-security-policy"] as string;
      expect(directive(csp, "script-src")).toEqual(["'self'"]);
      expect(directive(csp, "script-src-attr")).toEqual(["'none'"]);
      expect(directive(csp, "object-src")).toEqual(["'none'"]);
      expect(res.headers["x-content-type-options"]).toBe("nosniff");
      expect(res.headers["strict-transport-security"]).toBeDefined();
    },
  );

  // Why the strict policy is enough for Swagger UI. If this fails after an upgrade, the
  // docs page broke under `script-src 'self'`: relax the CSP for /docs only.
  it("Swagger UI's page has no inline scripts or event-handler attributes", async () => {
    const res = await request(app.getHttpServer()).get("/docs").expect(200);
    const scripts = [...res.text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
    expect(scripts.length).toBeGreaterThan(0);
    for (const [, attrs, body] of scripts) {
      expect(attrs).toMatch(/\bsrc=/);
      expect(body!.trim()).toBe("");
    }
    expect(res.text).not.toMatch(/\son[a-z]+\s*=/i);
  });

  it("serves the init script from the same origin, as the page expects", async () => {
    const res = await request(app.getHttpServer()).get("/docs/swagger-ui-init.js").expect(200);
    expect(res.text).toContain("SwaggerUIBundle");
  });
});
