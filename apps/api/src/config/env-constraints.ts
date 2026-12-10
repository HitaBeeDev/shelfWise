import type { z } from "zod";

import type { accessFields } from "./env-access-fields.js";
import type { integrationFields } from "./env-integration-fields.js";
import type { runtimeFields } from "./env-runtime-fields.js";

type Fields = typeof runtimeFields & typeof integrationFields & typeof accessFields;

export function validateEnvConstraints(
  env: z.output<z.ZodObject<Fields>>,
  ctx: z.RefinementCtx,
): void {
  if (env.NODE_ENV === "production" && env.WEB_ORIGIN === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["WEB_ORIGIN"],
      message: "is required in production (the website's origin, e.g. https://shelfwise.example)",
    });
  }
  if (env.NODE_ENV === "production" && env.COOKIE_SECRET === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["COOKIE_SECRET"],
      message: "is required in production (e.g. openssl rand -base64 48)",
    });
  }
  if ((env.BULL_BOARD_USER === undefined) !== (env.BULL_BOARD_PASSWORD === undefined)) {
    ctx.addIssue({
      code: "custom",
      path: [env.BULL_BOARD_USER === undefined ? "BULL_BOARD_USER" : "BULL_BOARD_PASSWORD"],
      message: "is needed too: set both BULL_BOARD_USER and BULL_BOARD_PASSWORD, or neither",
    });
  }
  if (env.NODE_ENV === "production" && env.RESEND_API_KEY === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["RESEND_API_KEY"],
      message: "is required in production (customers' order emails go out through Resend)",
    });
  }
  if (env.NODE_ENV === "production" && env.ADMIN_EMAIL === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["ADMIN_EMAIL"],
      message: "is required in production (where low-stock and payment alerts go)",
    });
  }
  if (env.NODE_ENV === "production" && env.EMAIL_FROM === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["EMAIL_FROM"],
      message: "is required in production (an address on the domain verified in Resend)",
    });
  }
  if (env.NODE_ENV === "production" && env.JWT_ACCESS_SECRET === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["JWT_ACCESS_SECRET"],
      message: "is required in production (e.g. openssl rand -base64 48)",
    });
  }
  if (env.NODE_ENV === "production" && env.INTERNAL_API_SECRET === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["INTERNAL_API_SECRET"],
      message:
        "is required in production (the same value as on the web app, or its pages share one rate limit)",
    });
  }
  if ((env.GOOGLE_CLIENT_ID === undefined) !== (env.GOOGLE_CLIENT_SECRET === undefined)) {
    ctx.addIssue({
      code: "custom",
      path: [env.GOOGLE_CLIENT_ID === undefined ? "GOOGLE_CLIENT_ID" : "GOOGLE_CLIENT_SECRET"],
      message: "is required with the other Google setting (set both or neither)",
    });
  }
  if (
    env.NODE_ENV === "production" &&
    env.GOOGLE_CLIENT_ID !== undefined &&
    env.GOOGLE_REDIRECT_URI === undefined
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["GOOGLE_REDIRECT_URI"],
      message: "is required in production when Google sign-in is set up",
    });
  }
  if (env.NODE_ENV === "production" && env.REVALIDATE_SECRET === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["REVALIDATE_SECRET"],
      message: "is required in production (the same value as on the web app)",
    });
  }
}
