import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from "@nestjs/swagger";
import { cleanupOpenApiDoc } from "nestjs-zod";

/** Where the docs live: `/docs`, outside the `/api/v1` prefix (a page, not an API route). */
export const DOCS_PATH = "docs";

/**
 * Name of the bearer scheme in the document. Routes that need an access token reference
 * it with `@ApiBearerAuth(BEARER_AUTH)` (the auth decorators in Phase 10 apply it), so the
 * token pasted under "Authorize" is sent on exactly those requests.
 */
export const BEARER_AUTH = "access-token";

/**
 * The OpenAPI document, generated from the controllers' Zod DTOs (`BodyDto`, `QueryDto`,
 * `ResponseDto` in ./validation.ts): the schemas in it are the shared ones from
 * `@shelfwise/shared`, so the docs describe what the pipe actually enforces.
 */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle("Shelfwise API")
    .setDescription(
      "REST API of the Shelfwise bookshop. Every non-2xx response has the body " +
        "`{ statusCode, error, message, details?, requestId }`; a 400 from validation puts " +
        "`{ fieldErrors, formErrors? }` in `details`, keyed by dot path into the input.",
    )
    .setVersion("1")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Access token from `POST /api/v1/auth/login` (the `accessToken` field).",
      },
      BEARER_AUTH,
    )
    .build();
  // Required with nestjs-zod: turns its DTO metadata into valid OpenAPI (refs, nullables,
  // query parameters split out of the query schema).
  return cleanupOpenApiDoc(SwaggerModule.createDocument(app, config));
}

/** Swagger UI at `/docs`, the raw document at `/docs/json`. */
export function setupSwagger(app: INestApplication): OpenAPIObject {
  const document = buildOpenApiDocument(app);
  SwaggerModule.setup(DOCS_PATH, app, document, {
    jsonDocumentUrl: `${DOCS_PATH}/json`,
    customSiteTitle: "Shelfwise API docs",
    // Keep the pasted token across reloads while trying requests out.
    swaggerOptions: { persistAuthorization: true },
  });
  return document;
}
