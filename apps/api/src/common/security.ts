import type { INestApplication } from "@nestjs/common";
import helmet from "helmet";

/**
 * Helmet's defaults everywhere, Swagger UI included: @nestjs/swagger 12 serves its init
 * code as a same-origin file, so no inline scripts need allowing. If an upgrade brings them
 * back (security.spec.ts fails), add a `/docs`-only exception, never a looser global policy.
 */
export function applySecurityHeaders(app: INestApplication): void {
  app.use(helmet());
}
