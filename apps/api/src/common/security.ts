import type { INestApplication } from "@nestjs/common";
import helmet from "helmet";

/**
 * Helmet's defaults on every response, Swagger UI included (CHECKLIST 9).
 *
 * Swagger UI doesn't need a relaxed CSP: @nestjs/swagger 12 serves its init code as a
 * same-origin file (`/docs/swagger-ui-init.js`) instead of an inline `<script>`, its only
 * inline code is `<style>` (allowed by Helmet's `style-src 'unsafe-inline'`), and "Try it
 * out" calls the same origin. Checked in a real browser: the page renders, Authorize and
 * Try it out work, no CSP violations. src/common/security.spec.ts fails if an upgrade
 * brings inline scripts back; only then add a `/docs`-only exception, never a looser
 * policy for the whole API.
 */
export function applySecurityHeaders(app: INestApplication): void {
  app.use(helmet());
}
